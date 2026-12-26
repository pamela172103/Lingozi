using Microsoft.Extensions.Options;

namespace Lingozi.Accounts.Authentication;

/// <summary>
/// Who may open the admin page: the emails in <see cref="AuthOptions.AdminEmails"/>, and only once the account has a password.
/// Registration does not prove who owns a mailbox, so <see cref="PasswordSignInService"/> lets nobody take a listed email that has no password yet.
/// </summary>
public sealed class AdminAccess(IOptions<AuthOptions> options)
{
    private readonly HashSet<string> _emails = (options.Value.AdminEmails ?? "")
        .Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(e => EmailAddressNormalizer.TryNormalize(e, out var normalized) ? normalized : null)
        .OfType<string>().ToHashSet(StringComparer.Ordinal);

    public bool IsListed(string normalizedEmail) => _emails.Contains(normalizedEmail);

    public bool IsAdmin(User? user) => user?.PasswordHash is not null && IsListed(user.NormalizedEmail);
}
