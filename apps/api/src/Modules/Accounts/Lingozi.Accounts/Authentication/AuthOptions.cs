using System.ComponentModel.DataAnnotations;

namespace Lingozi.Accounts.Authentication;

/// <summary>Settings under <c>Auth</c>. The HMAC key comes from the environment, never from source control (AGENTS.md §8).</summary>
public sealed class AuthOptions
{
    public const string SectionName = "Auth";
    public const int MinimumKeyBytes = 32;

    public bool AllowAnyDevelopmentCode { get; set; }

    /// <summary>
    /// Temporary demo switch that works in every environment: any 6 digits sign in as any email that has no password yet. Accounts with a password are not affected.
    /// Off by default. Turn it off before real people use the site.
    /// </summary>
    public bool AllowAnyCodeForDemo { get; set; }

    /// <summary>Base64 key (at least 32 bytes) for the HMAC-SHA256 of login codes (BR-AUTH-001).</summary>
    [Required]
    public string LoginCodeHmacKey { get; set; } = string.Empty;

    /// <summary>Sign-in code requests allowed per IP address per 10 minutes (BR-AUTH-013).</summary>
    [Range(1, 100_000)]
    public int RequestCodePerIpPer10Minutes { get; set; } = 10;

    /// <summary>Code verification attempts allowed per IP address per 10 minutes (BR-AUTH-013).</summary>
    [Range(1, 100_000)]
    public int VerifyCodePerIpPer10Minutes { get; set; } = 20;

    /// <summary>Registrations, password sign-ins and password changes allowed per IP address per 10 minutes. Each account also locks after 5 wrong passwords.</summary>
    [Range(1, 100_000)]
    public int PasswordPerIpPer10Minutes { get; set; } = 100;

    /// <summary>Emails that may open the admin page, separated by commas. Empty means nobody (see <see cref="AdminAccess"/>).</summary>
    public string? AdminEmails { get; set; }

    internal byte[] GetKeyBytes()
    {
        try
        {
            var bytes = Convert.FromBase64String(LoginCodeHmacKey);
            if (bytes.Length >= MinimumKeyBytes)
            {
                return bytes;
            }
        }
        catch (FormatException)
        {
            // Falls through to the shared error below.
        }

        throw new InvalidOperationException(
            $"Auth:LoginCodeHmacKey must be a base64 string of at least {MinimumKeyBytes} bytes (e.g. `openssl rand -base64 32`).");
    }
}
