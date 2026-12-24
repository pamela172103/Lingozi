using Lingozi.Library.Items;
using Lingozi.Library.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Lingozi.Library.Collections;

internal sealed class WordCollection
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string NormalizedName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public List<CollectionItem> Items { get; set; } = [];
}

internal sealed class CollectionItem
{
    public Guid CollectionId { get; set; }
    public Guid ItemId { get; set; }
    public Guid UserId { get; set; }
    public DateTime AddedAt { get; set; }
}

public sealed record CollectionSummary(Guid Id, string Name, string? Description, int Count, string Version);
public sealed record CollectionWord(Guid Id, string Term, string? Meaning);
public sealed record CollectionPage(IReadOnlyList<CollectionWord> Items, int Page, int TotalPages);
public sealed record CollectionDetail(CollectionSummary Collection, CollectionPage Members, CollectionPage Candidates);
public enum CollectionWrite { Saved, NotFound, Duplicate, Stale, Invalid }

public sealed class CollectionService(LibraryDbContext db, TimeProvider clock) : IWordCollections
{
    public const int NameLimit = 100;
    public const int DescriptionLimit = 500;
    private const int PageSize = 20;

    private IQueryable<WordCollection> Owned(Guid userId) => db.Collections.Where(c => c.UserId == userId);

    public Task<bool> ExistsAsync(Guid userId, Guid id, CancellationToken ct) =>
        Owned(userId).AnyAsync(c => c.Id == id, ct);

    public IQueryable<KnowledgeItem> Words(Guid userId, Guid? collectionId)
    {
        var words = db.Items.AsNoTracking().Where(i => i.UserId == userId && i.Kind == ItemKind.Word);
        return collectionId is { } id
            ? words.Where(i => db.CollectionItems.Any(m => m.CollectionId == id && m.ItemId == i.Id && m.UserId == userId))
            : words;
    }

    public Task<List<PracticeWord>> PracticeWordsAsync(Guid userId, Guid? collectionId, int count, bool ordered, CancellationToken ct)
    {
        var eligible = Words(userId, collectionId).Where(i => i.Meaning != null && i.Meaning != "");
        var sorted = ordered ? eligible.OrderBy(i => i.Term).ThenBy(i => i.Id) : eligible.OrderBy(_ => Guid.NewGuid());
        return sorted.Take(count).Select(i => new PracticeWord(i.Id, i.Term, i.Meaning!, i.PartOfSpeech,
            i.Examples.OrderBy(e => e.SortOrder).Select(e => new PracticeExample(e.Text, e.Translation)).FirstOrDefault())).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CollectionSummary>> ListAsync(Guid userId, CancellationToken ct)
    {
        var rows = await Owned(userId).AsNoTracking().OrderBy(c => c.Name).ThenBy(c => c.Id)
            .Select(c => new { c.Id, c.Name, c.Description, Count = c.Items.Count, c.RowVersion })
            .ToListAsync(ct);
        return rows.Select(c => new CollectionSummary(c.Id, c.Name, c.Description, c.Count, Convert.ToBase64String(c.RowVersion))).ToArray();
    }

    public async Task<CollectionDetail?> DetailAsync(Guid userId, Guid id, int page, int pickPage, string? search, CancellationToken ct)
    {
        var collection = await Owned(userId).AsNoTracking().SingleOrDefaultAsync(c => c.Id == id, ct);
        if (collection is null)
        {
            return null;
        }

        var members = await PageAsync(Words(userId, id), page, ct);
        var candidates = Words(userId, null)
            .Where(i => !db.CollectionItems.Any(m => m.CollectionId == id && m.ItemId == i.Id && m.UserId == userId));
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            candidates = candidates.Where(i => i.Term.Contains(term) || (i.Meaning != null && i.Meaning.Contains(term)));
        }

        var picks = await PageAsync(candidates, pickPage, ct);
        var count = await db.CollectionItems.CountAsync(i => i.UserId == userId && i.CollectionId == id, ct);
        return new CollectionDetail(new CollectionSummary(id, collection.Name, collection.Description, count,
            Convert.ToBase64String(collection.RowVersion)), members, picks);
    }

    public Task<CollectionWrite> SaveAsync(Guid userId, Guid id, string? name, string? description, string? version, bool isNew, CancellationToken ct)
    {
        var cleaned = ItemRules.Clean(name);
        var normalized = cleaned is null ? null : ItemRules.Normalize(cleaned);
        description = ItemRules.Clean(description);
        if (id == Guid.Empty || cleaned is null || cleaned.Length > NameLimit
            || normalized!.Length > NameLimit || description?.Length > DescriptionLimit
            || (!isNew && string.IsNullOrWhiteSpace(version)))
        {
            return Task.FromResult(CollectionWrite.Invalid);
        }

        return WriteAsync(userId, async token =>
        {
            var collection = await Owned(userId).SingleOrDefaultAsync(c => c.Id == id, token);
            if (isNew && collection is not null)
            {
                return CollectionWrite.Saved;
            }

            if (!isNew && collection is null)
            {
                return CollectionWrite.NotFound;
            }

            if (collection is not null && !string.Equals(Convert.ToBase64String(collection.RowVersion), version, StringComparison.Ordinal))
            {
                return CollectionWrite.Stale;
            }

            if (await Owned(userId).AnyAsync(c => c.Id != id && c.NormalizedName == normalized, token))
            {
                return CollectionWrite.Duplicate;
            }

            var now = clock.GetUtcNow().UtcDateTime;
            if (collection is null)
            {
                collection = new WordCollection { Id = id, UserId = userId, CreatedAt = now };
                db.Collections.Add(collection);
            }

            collection.Name = cleaned;
            collection.NormalizedName = normalized;
            collection.Description = description;
            collection.UpdatedAt = now;
            return CollectionWrite.Saved;
        }, ct);
    }

    public Task<CollectionWrite> DeleteAsync(Guid userId, Guid id, CancellationToken ct) =>
        WriteAsync(userId, async token =>
        {
            var collection = await Owned(userId).SingleOrDefaultAsync(c => c.Id == id, token);
            if (collection is null)
            {
                return CollectionWrite.NotFound;
            }

            db.Collections.Remove(collection);
            return CollectionWrite.Saved;
        }, ct);

    public Task<CollectionWrite> SetMemberAsync(Guid userId, Guid id, Guid itemId, bool add, CancellationToken ct) =>
        WriteAsync(userId, async token =>
        {
            if (!await ExistsAsync(userId, id, token) || !await Words(userId, null).AnyAsync(i => i.Id == itemId, token))
            {
                return CollectionWrite.NotFound;
            }

            var member = await db.CollectionItems.SingleOrDefaultAsync(
                i => i.UserId == userId && i.CollectionId == id && i.ItemId == itemId, token);
            if (add && member is null)
            {
                db.CollectionItems.Add(new CollectionItem
                {
                    UserId = userId,
                    CollectionId = id,
                    ItemId = itemId,
                    AddedAt = clock.GetUtcNow().UtcDateTime,
                });
            }
            else if (!add && member is not null)
            {
                db.CollectionItems.Remove(member);
            }

            return CollectionWrite.Saved;
        }, ct);

    private Task<CollectionWrite> WriteAsync(Guid userId, Func<CancellationToken, Task<CollectionWrite>> update, CancellationToken ct) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await UserLock.AcquireAsync(db, userId, token);
            var result = await update(token);
            await db.SaveChangesAsync(token);
            await transaction.CommitAsync(token);
            return result;
        }, ct);

    private static async Task<CollectionPage> PageAsync(IQueryable<KnowledgeItem> words, int requestedPage, CancellationToken ct)
    {
        var total = await words.CountAsync(ct);
        var pages = Math.Max(1, (total + PageSize - 1) / PageSize);
        var page = Math.Clamp(requestedPage, 1, pages);
        var items = await words.OrderBy(i => i.Term).ThenBy(i => i.Id).Skip((page - 1) * PageSize).Take(PageSize)
            .Select(i => new CollectionWord(i.Id, i.Term, i.Meaning)).ToListAsync(ct);
        return new CollectionPage(items, page, pages);
    }
}
