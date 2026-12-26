namespace Lingozi.Accounts.Authentication;

/// <summary>A person with an account (ERD §3.1 <c>accounts.Users</c>, subset used by US-AUTH-02). <see cref="EmailConfirmed"/> is true only after a code sent to the mailbox was entered.</summary>
public sealed class User
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string NormalizedEmail { get; set; } = string.Empty;
    public bool EmailConfirmed { get; set; }

    /// <summary>PBKDF2 hash (ASP.NET Core Identity). Null for accounts from before 2026-12-26 that have not set a password yet (ADR 0004).</summary>
    public string? PasswordHash { get; set; }

    /// <summary>Copied into each session. Changing it ends the sessions opened before (password set, changed or reset).</summary>
    public string SecurityStamp { get; set; } = string.Empty;

    /// <summary>Wrong passwords in a row since the last correct one.</summary>
    public int FailedPasswordAttempts { get; set; }

    /// <summary>No password is accepted before this time (UTC).</summary>
    public DateTime? LockedUntil { get; set; }

    /// <summary>Set while an admin has blocked the account (UTC). Unlike <see cref="LockedUntil"/> it ends only when an admin unblocks it.</summary>
    public DateTime? BlockedAt { get; set; }

    public DateTime CreatedAt { get; set; }
}
