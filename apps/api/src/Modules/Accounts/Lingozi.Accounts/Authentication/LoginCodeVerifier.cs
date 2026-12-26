using Lingozi.Accounts.Persistence;

namespace Lingozi.Accounts.Authentication;

public enum LoginCodeVerifyOutcome
{
    /// <summary>The code is correct: the account exists or was created, and the session may start.</summary>
    Succeeded,

    /// <summary>ERR-AUTH-400-01.</summary>
    InvalidEmail,

    /// <summary>Wrong code, fewer than 5 attempts so far: ERR-AUTH-401-01.</summary>
    Mismatch,

    /// <summary>The fifth wrong attempt invalidated the code: ERR-AUTH-403-02.</summary>
    Locked,

    /// <summary>No usable code: expired, used, or replaced by a newer code: ERR-AUTH-400-03.</summary>
    Unavailable,

    /// <summary>The code is right but an admin has blocked the account; nothing was changed: ERR-AUTH-403-04.</summary>
    Blocked,
}

public sealed record LoginCodeVerifyResult(LoginCodeVerifyOutcome Outcome, string? Email = null, Guid? UserId = null, int RemainingAttempts = 0, string? SecurityStamp = null);

/// <summary>
/// FR-AUTH-CODE-002: checks the newest usable code of an email, counts wrong attempts (BR-AUTH-002), and on success
/// marks the code consumed and finds or creates the account (BR-AUTH-003). All steps run in one transaction under the per-email lock.
/// </summary>
public sealed class LoginCodeVerifier(IAccountStore store, LoginCodeHasher hasher, TimeProvider clock, DevelopmentLoginMode development)
{
    public const int MaxAttempts = 5;

    /// <param name="change">Applied to the account in the same transaction once the code is right (new password).</param>
    public async Task<LoginCodeVerifyResult> VerifyAsync(string? email, string? code, CancellationToken cancellationToken, Action<User>? change = null)
    {
        if (!EmailAddressNormalizer.TryNormalize(email, out var normalized))
        {
            return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.InvalidEmail);
        }

        if (development.Enabled && (code is null || code.Length != 6 || code.Any(c => c is < '0' or > '9')))
            return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Mismatch, RemainingAttempts: MaxAttempts);

        return await store.WriteAsync(normalized, async ct =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            if (development.Enabled)
            {
                // "Any code" never opens an account that is protected by a password.
                var existing = await store.FindUserAsync(normalized, ct);
                if (existing?.BlockedAt is not null) return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Blocked);
                if (existing?.PasswordHash is not null)
                    return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Mismatch, RemainingAttempts: MaxAttempts);
                var developmentUser = await FindOrCreateUserAsync(normalized, now, confirmed: false, null, ct);
                return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Succeeded, normalized, developmentUser.Id, SecurityStamp: developmentUser.SecurityStamp);
            }

            // Codes of this email from the last hour (rate limits allow at most 5 per hour, BR-AUTH-009).
            var recent = await store.RecentCodesAsync(normalized, now.AddHours(-1), ct);
            var active = recent.FirstOrDefault(c => c.ConsumedAt == null && c.InvalidatedAt == null && c.ExpiresAt > now);

            if (active is null)
            {
                return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Unavailable);
            }

            // A code that was replaced, used, or expired is reported as unavailable (AC-06, AC-07), not as a wrong attempt on the current code.
            if (code is not null && !hasher.Verify(normalized, code, active.CodeHmac)
                && recent.Any(c => c != active && hasher.Verify(normalized, code, c.CodeHmac)))
            {
                return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Unavailable);
            }

            if (code is not null && hasher.Verify(normalized, code, active.CodeHmac))
            {
                active.ConsumedAt = now;
                if ((await store.FindUserAsync(normalized, ct))?.BlockedAt is not null)
                {
                    await store.SaveCodeAsync(active, ct);
                    return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Blocked);
                }

                var user = await FindOrCreateUserAsync(normalized, now, confirmed: true, change, ct);

                await store.SaveCodeAsync(active, ct);
                return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Succeeded, normalized, user.Id, SecurityStamp: user.SecurityStamp);
            }

            active.Attempts++;
            if (active.Attempts >= MaxAttempts)
            {
                active.InvalidatedAt = now;
                await store.SaveCodeAsync(active, ct);
                return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Locked);
            }

            await store.SaveCodeAsync(active, ct);
            return new LoginCodeVerifyResult(LoginCodeVerifyOutcome.Mismatch, RemainingAttempts: MaxAttempts - active.Attempts);
        }, cancellationToken);
    }

    private async Task<User> FindOrCreateUserAsync(string normalized, DateTime now, bool confirmed, Action<User>? change, CancellationToken ct)
    {
        var user = await store.FindUserAsync(normalized, ct);
        if (user is null)
        {
            user = new User
            {
                Email = normalized,
                NormalizedEmail = normalized,
                EmailConfirmed = confirmed,
                SecurityStamp = Guid.NewGuid().ToString("N"),
                CreatedAt = now,
            };
        }
        else if (confirmed) user.EmailConfirmed = true;
        change?.Invoke(user);
        await store.SaveUserAsync(user, ct);
        return user;
    }
}
