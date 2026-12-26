using System.Xml.Linq;
using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Email;
using Lingozi.Mongo;
using Microsoft.AspNetCore.DataProtection.Repositories;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Lingozi.Accounts.Persistence;

internal sealed class MongoAccountStore(MongoStorage storage) : IAccountStore
{
    private IMongoCollection<User> Users => storage.Database.GetCollection<User>("users");
    private IMongoCollection<EmailLoginCode> Codes => storage.Database.GetCollection<EmailLoginCode>("emailLoginCodes");
    private IMongoCollection<EmailOutboxMessage> Outbox => storage.Database.GetCollection<EmailOutboxMessage>("emailOutbox");
    private IClientSessionHandle? _session;
    private IClientSessionHandle Session => _session ?? throw new InvalidOperationException("Account write transaction required.");

    public async Task InitializeAsync(CancellationToken ct)
    {
        await Users.Indexes.CreateOneAsync(new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(u => u.NormalizedEmail), new CreateIndexOptions { Unique = true }), cancellationToken: ct);
        await Codes.Indexes.CreateOneAsync(new CreateIndexModel<EmailLoginCode>(Builders<EmailLoginCode>.IndexKeys.Ascending(c => c.Email).Descending(c => c.CreatedAt)), cancellationToken: ct);
        await Outbox.Indexes.CreateOneAsync(new CreateIndexModel<EmailOutboxMessage>(Builders<EmailOutboxMessage>.IndexKeys.Ascending(m => m.Status).Ascending(m => m.NextAttemptAt)), cancellationToken: ct);
    }

    public Task<T> WriteAsync<T>(string email, Func<CancellationToken, Task<T>> write, CancellationToken ct) =>
        storage.WriteAsync("email:" + email, async (session, token) =>
        {
            _session = session;
            try { return await write(token); }
            finally { _session = null; }
        }, ct);

    public Task<List<EmailLoginCode>> RecentCodesAsync(string email, DateTime cutoff, CancellationToken ct) =>
        Codes.Find(Session, c => c.Email == email && c.CreatedAt > cutoff)
            .SortByDescending(c => c.CreatedAt).ThenByDescending(c => c.Id).ToListAsync(ct);

    public async Task InvalidateCodesAsync(string email, DateTime now, CancellationToken ct) =>
        await Codes.UpdateManyAsync(Session, c => c.Email == email && c.ConsumedAt == null && c.InvalidatedAt == null,
            Builders<EmailLoginCode>.Update.Set(c => c.InvalidatedAt, now), cancellationToken: ct);

    public async Task AddCodeAsync(EmailLoginCode code, EmailOutboxMessage message, CancellationToken ct)
    {
        code.Id = Guid.CreateVersion7();
        message.Id = Guid.CreateVersion7();
        await Codes.InsertOneAsync(Session, code, cancellationToken: ct);
        await Outbox.InsertOneAsync(Session, message, cancellationToken: ct);
    }

    public Task<User?> FindUserAsync(string email, CancellationToken ct) =>
        Users.Find(Session, u => u.NormalizedEmail == email).FirstOrDefaultAsync(ct)!;

    public Task<User?> ReadUserAsync(string email, CancellationToken ct) =>
        Users.Find(u => u.NormalizedEmail == email).FirstOrDefaultAsync(ct)!;

    public Task<User?> ReadUserAsync(Guid id, CancellationToken ct) =>
        Users.Find(u => u.Id == id).FirstOrDefaultAsync(ct)!;

    public async Task<List<AccountSummary>> ListUsersAsync(CancellationToken ct)
    {
        // Compared here, not in the query: for MongoDB a field that is missing (accounts from before blocking existed) is not equal to null.
        var users = await Users.Find(Builders<User>.Filter.Empty).Project(u => new { u.Id, u.Email, u.CreatedAt, u.BlockedAt }).ToListAsync(ct);
        return [.. users.Select(u => new AccountSummary(u.Id, u.Email, u.CreatedAt, u.BlockedAt is not null))];
    }

    public async Task SaveUserAsync(User user, CancellationToken ct)
    {
        if (user.Id == Guid.Empty)
        {
            user.Id = Guid.CreateVersion7();
            await Users.InsertOneAsync(Session, user, cancellationToken: ct);
        }
        else
        {
            await Users.ReplaceOneAsync(Session, u => u.Id == user.Id, user, cancellationToken: ct);
        }
    }

    public async Task DeleteUserAsync(User user, CancellationToken ct)
    {
        await Codes.DeleteManyAsync(Session, c => c.Email == user.NormalizedEmail, cancellationToken: ct);
        await Outbox.DeleteManyAsync(Session, m => m.ToAddress == user.NormalizedEmail, cancellationToken: ct);
        await Users.DeleteOneAsync(Session, u => u.Id == user.Id, cancellationToken: ct);
        // The write guard of the email holds the address too. The unique index still stops two accounts with one email.
        await storage.Database.GetCollection<BsonDocument>("writeGuards")
            .DeleteOneAsync(Session, Builders<BsonDocument>.Filter.Eq("_id", "email:" + user.NormalizedEmail), cancellationToken: ct);
    }

    public async Task SaveCodeAsync(EmailLoginCode code, CancellationToken ct) =>
        await Codes.ReplaceOneAsync(Session, c => c.Id == code.Id, code, cancellationToken: ct);

    public Task<List<EmailOutboxMessage>> GetDueAsync(DateTime now, int count, CancellationToken ct) =>
        Outbox.Find(m => m.Status == EmailOutboxStatus.Pending && m.NextAttemptAt <= now)
            .SortBy(m => m.NextAttemptAt).Limit(count).ToListAsync(ct);

    public async Task<EmailOutboxMessage?> ClaimAsync(EmailOutboxMessage message, DateTime now, CancellationToken ct)
    {
        // Use NextAttemptAt as a short lease. Another instance can recover pending mail after a crash.
        var update = Builders<EmailOutboxMessage>.Update.Set(m => m.NextAttemptAt, now.AddMinutes(5));
        return await Outbox.FindOneAndUpdateAsync(m => m.Id == message.Id && m.Status == EmailOutboxStatus.Pending && m.NextAttemptAt <= now,
            update, new FindOneAndUpdateOptions<EmailOutboxMessage> { ReturnDocument = ReturnDocument.After }, ct);
    }

    public async Task SaveMessageAsync(EmailOutboxMessage message, DateTime lease, CancellationToken ct) =>
        await Outbox.ReplaceOneAsync(m => m.Id == message.Id && m.Status == EmailOutboxStatus.Pending && m.NextAttemptAt == lease,
            message, cancellationToken: ct);

    public async Task DeleteOldMessagesAsync(DateTime cutoff, CancellationToken ct) =>
        await Outbox.DeleteManyAsync(m => m.Status != EmailOutboxStatus.Pending && m.CreatedAt < cutoff, ct);
}

internal sealed class MongoKeyRepository(MongoStorage storage) : IXmlRepository
{
    private IMongoCollection<BsonDocument> Keys => storage.Database.GetCollection<BsonDocument>("dataProtectionKeys");

    public IReadOnlyCollection<XElement> GetAllElements() =>
        Keys.Find(Builders<BsonDocument>.Filter.Empty).ToList().Select(key => XElement.Parse(key["xml"].AsString)).ToArray();

    public void StoreElement(XElement element, string friendlyName) =>
        Keys.InsertOne(new BsonDocument { ["name"] = friendlyName, ["xml"] = element.ToString(SaveOptions.DisableFormatting) });
}
