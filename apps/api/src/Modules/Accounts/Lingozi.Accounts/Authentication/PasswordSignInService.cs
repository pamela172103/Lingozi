using Lingozi.Accounts.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Lingozi.Accounts.Authentication;

public enum PasswordOutcome
{
    Succeeded,

    /// <summary>ERR-AUTH-400-01.</summary>
    InvalidEmail,

    /// <summary>The new password breaks <see cref="PasswordRules"/>: ERR-AUTH-400-06.</summary>
    InvalidPassword,

    /// <summary>Unknown email or wrong password, never told apart: ERR-AUTH-401-03.</summary>
    WrongCredentials,

    /// <summary>Too many wrong passwords in a row: ERR-AUTH-403-03.</summary>
    Locked,

    /// <summary>The email already has an account with a password: ERR-AUTH-409-03.</summary>
    EmailTaken,

    /// <summary>The email has an account without a password; only its mailbox can prove who owns it: ERR-AUTH-409-04.</summary>
    NeedsEmailCode,

    /// <summary>An admin has blocked the account. Sign-in tells this only once the password is right: ERR-AUTH-403-04.</summary>
    Blocked,
}

public sealed record PasswordResult(PasswordOutcome Outcome, User? User = null, int RetryAfterSeconds = 0);

/// <summary>What a new password must satisfy. The web app mirrors this in <c>src/lib/auth/password.ts</c>.</summary>
public static class PasswordRules
{
    public const int MinLength = 8;
    public const int MaxLength = 128;

    private static readonly HashSet<string> TooCommon = new(StringComparer.OrdinalIgnoreCase)
    {
        "password", "password1", "password123", "passw0rd", "12345678", "123456789", "1234567890", "87654321", "11223344",
        "qwertyui", "qwertyuiop", "qwerty123", "1q2w3e4r", "abcd1234", "abc12345", "iloveyou", "matkhau123", "matkhau1", "lingozi123",
    };

    public static bool IsValid(string? password, string normalizedEmail) =>
        password is { Length: >= MinLength and <= MaxLength }
        && !string.IsNullOrWhiteSpace(password)
        && password.Distinct().Take(2).Count() > 1
        && !TooCommon.Contains(password)
        && !string.Equals(password, normalizedEmail, StringComparison.OrdinalIgnoreCase);
}

/// <summary>Registration, sign-in and password change with email and password (ADR 0004, amended 2026-12-26).</summary>
public sealed class PasswordSignInService(IAccountStore store, TimeProvider clock, DevelopmentLoginMode development, AdminAccess admins)
{
    public const int MaxFailures = 5;
    public static readonly TimeSpan LockTime = TimeSpan.FromMinutes(15);

    // PBKDF2 with HMAC-SHA512. The iteration count is stored in each hash, so raising it later upgrades accounts as they sign in.
    private static readonly PasswordHasher<User> Hasher = new(Options.Create(new PasswordHasherOptions { IterationCount = 210_000 }));
    private static readonly User Nobody = new();
    private static readonly Lazy<string> NobodyHash = new(() => Hasher.HashPassword(Nobody, Guid.NewGuid().ToString()));

    public async Task<PasswordResult> RegisterAsync(string? email, string? password, CancellationToken cancellationToken)
    {
        if (!EmailAddressNormalizer.TryNormalize(email, out var normalized)) return new(PasswordOutcome.InvalidEmail);
        if (!PasswordRules.IsValid(password, normalized)) return new(PasswordOutcome.InvalidPassword);

        var hash = Hasher.HashPassword(Nobody, password!);
        return await store.WriteAsync(normalized, async ct =>
        {
            var user = await store.FindUserAsync(normalized, ct);
            if (user?.PasswordHash is not null) return new PasswordResult(PasswordOutcome.EmailTaken);

            if (user?.BlockedAt is not null) return new PasswordResult(PasswordOutcome.Blocked);

            // An admin email is never handed to whoever registers it first.
            if (admins.IsListed(normalized)) return new PasswordResult(PasswordOutcome.NeedsEmailCode);

            // Demo mode already lets anyone into an account without a password, so setting one here gives nothing extra away
            // and keeps the data saved so far. Outside demo mode the owner has to prove the mailbox (ResetPassword).
            if (user is not null && !development.Enabled) return new PasswordResult(PasswordOutcome.NeedsEmailCode);

            user ??= new User { Email = normalized, NormalizedEmail = normalized, CreatedAt = clock.GetUtcNow().UtcDateTime };
            SetPassword(user, hash);
            await store.SaveUserAsync(user, ct);
            return new PasswordResult(PasswordOutcome.Succeeded, user);
        }, cancellationToken);
    }

    public async Task<PasswordResult> SignInAsync(string? email, string? password, CancellationToken cancellationToken)
    {
        if (!EmailAddressNormalizer.TryNormalize(email, out var normalized)) return new(PasswordOutcome.InvalidEmail);
        if (string.IsNullOrEmpty(password) || password.Length > PasswordRules.MaxLength) return new(PasswordOutcome.WrongCredentials);

        if ((await store.ReadUserAsync(normalized, cancellationToken))?.PasswordHash is null)
        {
            // Same work as for a real account, so the answer time does not tell whether the email has one.
            Hasher.VerifyHashedPassword(Nobody, NobodyHash.Value, password);
            return new(PasswordOutcome.WrongCredentials);
        }

        return await store.WriteAsync(normalized, async ct =>
        {
            var user = await store.FindUserAsync(normalized, ct);
            if (user is null) return new PasswordResult(PasswordOutcome.WrongCredentials);
            var check = await CheckAsync(user, password, ct);
            return check.Outcome == PasswordOutcome.Succeeded && user.BlockedAt is not null ? new PasswordResult(PasswordOutcome.Blocked) : check;
        }, cancellationToken);
    }

    /// <summary>Changes the password of the signed-in account. Every other session of the account ends.</summary>
    public async Task<PasswordResult> ChangeAsync(Guid userId, string? current, string? next, CancellationToken cancellationToken)
    {
        if (await store.ReadUserAsync(userId, cancellationToken) is not { } known) return new(PasswordOutcome.WrongCredentials);
        if (!PasswordRules.IsValid(next, known.NormalizedEmail)) return new(PasswordOutcome.InvalidPassword);

        var hash = Hasher.HashPassword(Nobody, next!);
        return await store.WriteAsync(known.NormalizedEmail, async ct =>
        {
            var user = await store.FindUserAsync(known.NormalizedEmail, ct);
            if (user is null) return new PasswordResult(PasswordOutcome.WrongCredentials);
            if (user.PasswordHash is not null)
            {
                var check = await CheckAsync(user, current ?? string.Empty, ct);
                if (check.Outcome != PasswordOutcome.Succeeded) return check;
            }
            else if (admins.IsListed(user.NormalizedEmail))
            {
                return new PasswordResult(PasswordOutcome.NeedsEmailCode);
            }

            SetPassword(user, hash);
            await store.SaveUserAsync(user, ct);
            return new PasswordResult(PasswordOutcome.Succeeded, user);
        }, cancellationToken);
    }

    /// <summary>Prepares the change that <see cref="LoginCodeVerifier"/> applies once the emailed code is right; null when the password is not allowed.</summary>
    public static Action<User>? PrepareReset(string? email, string? password)
    {
        if (!EmailAddressNormalizer.TryNormalize(email, out var normalized) || !PasswordRules.IsValid(password, normalized)) return null;
        var hash = Hasher.HashPassword(Nobody, password!);
        return user => SetPassword(user, hash);
    }

    /// <summary>Checks a password inside the per-email lock and counts failures: 5 wrong ones in a row lock the account for 15 minutes.</summary>
    private async Task<PasswordResult> CheckAsync(User user, string password, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        if (user.LockedUntil is { } until && until > now) return Locked(until - now);
        if (user.PasswordHash is null) return new(PasswordOutcome.WrongCredentials);

        var verified = Hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (verified == PasswordVerificationResult.Failed)
        {
            user.FailedPasswordAttempts++;
            var lockNow = user.FailedPasswordAttempts >= MaxFailures;
            if (lockNow)
            {
                user.FailedPasswordAttempts = 0;
                user.LockedUntil = now + LockTime;
            }

            await store.SaveUserAsync(user, ct);
            return lockNow ? Locked(LockTime) : new(PasswordOutcome.WrongCredentials);
        }

        if (user.FailedPasswordAttempts > 0 || user.LockedUntil is not null || verified == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.FailedPasswordAttempts = 0;
            user.LockedUntil = null;
            if (verified == PasswordVerificationResult.SuccessRehashNeeded) user.PasswordHash = Hasher.HashPassword(user, password);
            await store.SaveUserAsync(user, ct);
        }

        return new(PasswordOutcome.Succeeded, user);
    }

    private static PasswordResult Locked(TimeSpan left) => new(PasswordOutcome.Locked, RetryAfterSeconds: Math.Max(1, (int)Math.Ceiling(left.TotalSeconds)));

    private static void SetPassword(User user, string hash)
    {
        user.PasswordHash = hash;
        user.SecurityStamp = Guid.NewGuid().ToString("N"); // ends the sessions opened before this change
        user.FailedPasswordAttempts = 0;
        user.LockedUntil = null;
    }
}
