using Lingozi.Mongo;
using Microsoft.EntityFrameworkCore;
using MongoDB.Driver;

namespace Lingozi.Practice;

internal interface IPracticeStore
{
    Task<PracticeSession?> LoadAsync(Guid userId, Guid id, bool forUpdate, CancellationToken ct);
    Task<bool> InsertAsync(PracticeSession session, CancellationToken ct);
    Task<bool> SaveAsync(PracticeSession session, CancellationToken ct);
}

internal sealed class SqlPracticeStore(PracticeDbContext db) : IPracticeStore
{
    public Task<PracticeSession?> LoadAsync(Guid userId, Guid id, bool forUpdate, CancellationToken ct)
    {
        var owned = db.Sessions.Include(s => s.Attempts).Where(s => s.UserId == userId && s.Id == id && s.Mode == 1);
        return (forUpdate ? owned : owned.AsNoTracking()).SingleOrDefaultAsync(ct);
    }

    public async Task<bool> InsertAsync(PracticeSession session, CancellationToken ct)
    {
        db.Sessions.Add(session);
        try
        {
            await db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateException)
        {
            if (await LoadAsync(session.UserId, session.Id, forUpdate: false, ct) is null) throw;
            return false;
        }
    }

    public async Task<bool> SaveAsync(PracticeSession session, CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
    }
}

internal sealed class MongoPracticeStore(MongoStorage storage) : IPracticeStore, IAccountData
{
    private IMongoCollection<PracticeSession> Sessions => storage.Database.GetCollection<PracticeSession>("practiceSessions");

    public Task DeleteAccountDataAsync(Guid userId, CancellationToken ct) => Sessions.DeleteManyAsync(s => s.UserId == userId, ct);

    public Task InitializeAsync(CancellationToken ct) =>
        Sessions.Indexes.CreateOneAsync(new CreateIndexModel<PracticeSession>(Builders<PracticeSession>.IndexKeys.Ascending(s => s.UserId).Descending(s => s.StartedAt)), cancellationToken: ct);

    public async Task<PracticeSession?> LoadAsync(Guid userId, Guid id, bool forUpdate, CancellationToken ct) =>
        await Sessions.Find(s => s.UserId == userId && s.Id == id && s.Mode == 1).FirstOrDefaultAsync(ct);

    public async Task<bool> InsertAsync(PracticeSession session, CancellationToken ct)
    {
        session.RowVersion = Guid.NewGuid().ToByteArray();
        try
        {
            await Sessions.InsertOneAsync(session, cancellationToken: ct);
            return true;
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            if (await LoadAsync(session.UserId, session.Id, forUpdate: false, ct) is null) throw;
            return false;
        }
    }

    public async Task<bool> SaveAsync(PracticeSession session, CancellationToken ct)
    {
        var version = session.RowVersion;
        session.RowVersion = Guid.NewGuid().ToByteArray();
        var filter = Builders<PracticeSession>.Filter.Where(s => s.UserId == session.UserId && s.Id == session.Id)
            & Builders<PracticeSession>.Filter.Eq(s => s.RowVersion, version);
        var result = await Sessions.ReplaceOneAsync(filter, session, cancellationToken: ct);
        return result.MatchedCount == 1;
    }
}
