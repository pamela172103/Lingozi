using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Email;
using Microsoft.EntityFrameworkCore;

namespace Lingozi.Accounts.Persistence;

public sealed record AccountSummary(Guid Id, string Email, DateTime CreatedAt, bool IsBlocked);

public interface IAccountStore
{
    Task<T> WriteAsync<T>(string email, Func<CancellationToken, Task<T>> write, CancellationToken ct);
    Task<List<EmailLoginCode>> RecentCodesAsync(string email, DateTime cutoff, CancellationToken ct);
    Task InvalidateCodesAsync(string email, DateTime now, CancellationToken ct);
    Task AddCodeAsync(EmailLoginCode code, EmailOutboxMessage message, CancellationToken ct);
    Task<User?> FindUserAsync(string email, CancellationToken ct);
    /// <summary>Reads an account without the write lock.</summary>
    Task<User?> ReadUserAsync(string email, CancellationToken ct);
    Task<User?> ReadUserAsync(Guid id, CancellationToken ct);
    /// <summary>Every account, for the admin statistics.</summary>
    Task<List<AccountSummary>> ListUsersAsync(CancellationToken ct);
    Task SaveUserAsync(User user, CancellationToken ct);
    /// <summary>Removes the account, its sign-in codes and its queued mail.</summary>
    Task DeleteUserAsync(User user, CancellationToken ct);
    Task SaveCodeAsync(EmailLoginCode code, CancellationToken ct);
    Task<List<EmailOutboxMessage>> GetDueAsync(DateTime now, int count, CancellationToken ct);
    Task<EmailOutboxMessage?> ClaimAsync(EmailOutboxMessage message, DateTime now, CancellationToken ct);
    Task SaveMessageAsync(EmailOutboxMessage message, DateTime lease, CancellationToken ct);
    Task DeleteOldMessagesAsync(DateTime cutoff, CancellationToken ct);
}

internal sealed class SqlAccountStore(AccountsDbContext db) : IAccountStore
{
    public Task<T> WriteAsync<T>(string email, Func<CancellationToken, Task<T>> write, CancellationToken ct) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await EmailLock.AcquireAsync(db, email, token);
            var result = await write(token);
            await db.SaveChangesAsync(token);
            await transaction.CommitAsync(token);
            return result;
        }, ct);

    public Task<List<EmailLoginCode>> RecentCodesAsync(string email, DateTime cutoff, CancellationToken ct) =>
        db.EmailLoginCodes.Where(c => c.Email == email && c.CreatedAt > cutoff)
            .OrderByDescending(c => c.CreatedAt).ThenByDescending(c => c.Id).ToListAsync(ct);

    public async Task InvalidateCodesAsync(string email, DateTime now, CancellationToken ct) =>
        await db.EmailLoginCodes.Where(c => c.Email == email && c.ConsumedAt == null && c.InvalidatedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.InvalidatedAt, now), ct);

    public Task AddCodeAsync(EmailLoginCode code, EmailOutboxMessage message, CancellationToken ct)
    {
        db.EmailLoginCodes.Add(code);
        db.EmailOutbox.Add(message);
        return Task.CompletedTask;
    }

    public Task<User?> FindUserAsync(string email, CancellationToken ct) =>
        db.Users.FirstOrDefaultAsync(u => u.NormalizedEmail == email, ct);

    public Task<User?> ReadUserAsync(string email, CancellationToken ct) =>
        db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.NormalizedEmail == email, ct);

    public Task<User?> ReadUserAsync(Guid id, CancellationToken ct) =>
        db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<List<AccountSummary>> ListUsersAsync(CancellationToken ct) =>
        db.Users.AsNoTracking().Select(u => new AccountSummary(u.Id, u.Email, u.CreatedAt, u.BlockedAt != null)).ToListAsync(ct);

    public Task SaveUserAsync(User user, CancellationToken ct)
    {
        if (db.Entry(user).State == EntityState.Detached) db.Users.Add(user);
        return Task.CompletedTask;
    }

    public async Task DeleteUserAsync(User user, CancellationToken ct)
    {
        await db.EmailLoginCodes.Where(c => c.Email == user.NormalizedEmail).ExecuteDeleteAsync(ct);
        await db.EmailOutbox.Where(m => m.ToAddress == user.NormalizedEmail).ExecuteDeleteAsync(ct);
        db.Users.Remove(user);
    }

    public Task SaveCodeAsync(EmailLoginCode code, CancellationToken ct) => Task.CompletedTask;

    public Task<List<EmailOutboxMessage>> GetDueAsync(DateTime now, int count, CancellationToken ct) =>
        db.EmailOutbox.Where(m => m.Status == EmailOutboxStatus.Pending && m.NextAttemptAt <= now)
            .OrderBy(m => m.NextAttemptAt).Take(count).ToListAsync(ct);

    public Task SaveMessageAsync(EmailOutboxMessage message, DateTime lease, CancellationToken ct) =>
        db.SaveChangesAsync(ct);

    public Task<EmailOutboxMessage?> ClaimAsync(EmailOutboxMessage message, DateTime now, CancellationToken ct) =>
        Task.FromResult<EmailOutboxMessage?>(message);

    public async Task DeleteOldMessagesAsync(DateTime cutoff, CancellationToken ct) =>
        await db.EmailOutbox.Where(m => m.Status != EmailOutboxStatus.Pending && m.CreatedAt < cutoff).ExecuteDeleteAsync(ct);
}
