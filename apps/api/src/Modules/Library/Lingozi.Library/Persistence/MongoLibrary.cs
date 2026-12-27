using System.Text.RegularExpressions;
using Lingozi.Library.Collections;
using Lingozi.Library.Items;
using Lingozi.Mongo;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Lingozi.Library.Persistence;

internal sealed class MongoLibrary(MongoStorage storage, TimeProvider clock) : IKnowledgeItems, IWordCollections, IWordExport, IAccountData
{
    private const int CollectionPageSize = 20;
    private static readonly Collation Alphabetical = new("en", strength: CollationStrength.Secondary);
    private static readonly FilterDefinitionBuilder<KnowledgeItem> WordsFilter = Builders<KnowledgeItem>.Filter;
    private IMongoCollection<KnowledgeItem> Items => storage.Database.GetCollection<KnowledgeItem>("knowledgeItems");
    private IMongoCollection<WordCollection> Collections => storage.Database.GetCollection<WordCollection>("wordCollections");

    public async Task InitializeAsync(CancellationToken ct)
    {
        var keys = Builders<KnowledgeItem>.IndexKeys;
        await Items.Indexes.CreateManyAsync(
        [
            new(keys.Ascending(i => i.UserId).Ascending(i => i.Kind).Descending(i => i.CreatedAt).Descending(i => i.Id)),
            new(keys.Ascending(i => i.UserId).Ascending(i => i.Kind).Ascending(i => i.NormalizedTerm).Descending(i => i.CreatedAt)),
            new(keys.Ascending(i => i.UserId).Ascending(i => i.CollectionIds)),
            new(keys.Ascending(i => i.UserId).Ascending(i => i.ClientRequestId), new CreateIndexOptions<KnowledgeItem>
            {
                Unique = true, PartialFilterExpression = WordsFilter.Type(i => i.ClientRequestId, BsonType.Binary),
            }),
        ], ct);
        await Collections.Indexes.CreateOneAsync(new CreateIndexModel<WordCollection>(Builders<WordCollection>.IndexKeys.Ascending(c => c.UserId).Ascending(c => c.NormalizedName),
            new CreateIndexOptions { Unique = true }), cancellationToken: ct);
    }

    private Task<T> WriteAsync<T>(Guid userId, Func<IClientSessionHandle, CancellationToken, Task<T>> write, CancellationToken ct) =>
        storage.WriteAsync($"library:{userId:D}", write, ct);

    public Task DeleteAccountDataAsync(Guid userId, CancellationToken ct) => WriteAsync(userId, async (session, token) =>
    {
        await Items.DeleteManyAsync(session, i => i.UserId == userId, cancellationToken: token);
        return await Collections.DeleteManyAsync(session, c => c.UserId == userId, cancellationToken: token);
    }, ct);

    private static FilterDefinition<KnowledgeItem> Words(Guid userId, Guid? collectionId)
    {
        var owner = WordsFilter.Where(i => i.UserId == userId && i.Kind == ItemKind.Word);
        return collectionId is { } id ? owner & WordsFilter.AnyEq(i => i.CollectionIds, id) : owner;
    }

    public async Task<CreateItemResult> CreateAsync(Guid userId, KnowledgeItemInput? input, CancellationToken ct)
    {
        var (valid, errors) = ItemValidator.Validate(input);
        if (valid is null) return new(CreateItemOutcome.Invalid, Errors: errors);
        return await WriteAsync<CreateItemResult>(userId, async (session, token) =>
        {
            var existing = await Items.Find(session, i => i.UserId == userId && i.ClientRequestId == valid.ClientRequestId)
                .FirstOrDefaultAsync(token);
            if (existing is not null) return new(CreateItemOutcome.Existing, ItemDetail.From(existing));

            var collectionId = input?.CollectionId ?? Guid.Empty;
            if (valid.Kind == ItemKind.Word)
            {
                if (collectionId == Guid.Empty) return new(CreateItemOutcome.Invalid, Errors: Error("collectionId", "required"));
                if (!await Collections.Find(session, c => c.Id == collectionId && c.UserId == userId).AnyAsync(token))
                    return new(CreateItemOutcome.Invalid, Errors: Error("collectionId", "invalid"));
            }

            if (await Items.CountDocumentsAsync(session, i => i.UserId == userId, cancellationToken: token) >= ItemRules.MaxItemsPerUser)
                return new(CreateItemOutcome.LimitReached);

            var item = NewItem(userId, valid, collectionId);
            await Items.InsertOneAsync(session, item, cancellationToken: token);
            return new(CreateItemOutcome.Created, ItemDetail.From(item));
        }, ct);
    }

    public async Task<CreateWordBatchResult> CreateWordBatchAsync(Guid userId, WordBatchInput input, CancellationToken ct)
    {
        var (words, requestIds, errors) = KnowledgeItemService.ValidateBatch(input);
        if (errors.Count > 0) return new(errors);
        return await WriteAsync<CreateWordBatchResult>(userId, async (session, token) =>
        {
            if (!await Collections.Find(session, c => c.Id == input.CollectionId && c.UserId == userId).AnyAsync(token))
                return new(Error("collectionId", "invalid"));

            var existing = await Items.Find(session, i => i.UserId == userId && i.ClientRequestId != null &&
                    requestIds.Contains(i.ClientRequestId.Value)).ToListAsync(token);
            if (existing.Count > 0)
                return existing.Count == words.Count && existing.All(i => i.CollectionIds.Contains(input.CollectionId))
                    ? new() : new(Error("items", "invalid"));

            if (await Items.CountDocumentsAsync(session, i => i.UserId == userId, cancellationToken: token) > ItemRules.MaxItemsPerUser - words.Count)
                return new(LimitReached: true);

            await Items.InsertManyAsync(session, words.Select(word => NewItem(userId, word, input.CollectionId)), cancellationToken: token);
            return new();
        }, ct);
    }

    private KnowledgeItem NewItem(Guid userId, ValidItem valid, Guid collectionId)
    {
        var item = KnowledgeItemService.BuildItem(userId, valid, clock.GetUtcNow().UtcDateTime);
        item.RowVersion = Guid.NewGuid().ToByteArray();
        if (valid.Kind == ItemKind.Word) item.CollectionIds.Add(collectionId);
        return item;
    }

    public async Task<ItemPage> ListAsync(Guid userId, ItemKind kind, int page, int pageSize, CancellationToken ct)
    {
        var filter = WordsFilter.Where(i => i.UserId == userId && i.Kind == kind);
        var count = (int)await Items.CountDocumentsAsync(filter, cancellationToken: ct);
        var offset = ((long)page - 1) * pageSize;
        var items = offset >= count ? [] : await Items.Find(filter).SortByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id)
            .Skip((int)offset).Limit(pageSize).ToListAsync(ct);
        return new(items.Select(Summary).ToArray(), page, pageSize, count);
    }

    public async Task<SimilarItemsResponse> FindSimilarAsync(Guid userId, ItemKind kind, string? term, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(term)) return new([], 0);
        var normalized = ItemRules.Normalize(term);
        var filter = WordsFilter.Where(i => i.UserId == userId && i.Kind == kind && i.NormalizedTerm == normalized);
        var count = (int)await Items.CountDocumentsAsync(filter, cancellationToken: ct);
        var items = await Items.Find(filter).SortByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id)
            .Limit(KnowledgeItemService.MaxSimilarItems).ToListAsync(ct);
        return new(items.Select(Summary).ToArray(), count);
    }

    public async Task<List<OwnMeaning>> OwnMeaningsAsync(Guid userId, ItemKind kind, string normalized, CancellationToken ct)
    {
        var rows = await Items.Find(i => i.UserId == userId && i.Kind == kind && i.NormalizedTerm == normalized && i.Meaning != null)
            .SortByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id).Limit(50).Project(i => new { i.Meaning, i.PartOfSpeech }).ToListAsync(ct);
        return rows.ConvertAll(row => new OwnMeaning(row.Meaning!, row.PartOfSpeech));
    }

    public async Task<ItemDetail?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var item = await Items.Find(i => i.Id == id && i.UserId == userId).FirstOrDefaultAsync(ct);
        return item is null ? null : ItemDetail.From(item);
    }

    public async Task<UpdateItemResult> UpdateAsync(Guid userId, Guid id, KnowledgeItemInput? input, CancellationToken ct)
    {
        var (valid, errors) = ItemValidator.Validate(input, requireClientRequestId: false);
        byte[]? version = null;
        if (string.IsNullOrWhiteSpace(input?.Version))
            errors["version"] = "required";
        else
        {
            try { version = Convert.FromBase64String(input.Version); }
            catch (FormatException) { errors["version"] = "invalid"; }
        }
        if (valid is null || version is null || errors.Count > 0) return new(UpdateItemOutcome.Invalid, Errors: errors);

        return await WriteAsync<UpdateItemResult>(userId, async (session, token) =>
        {
            var filter = WordsFilter.Where(i => i.Id == id && i.UserId == userId);
            var existing = await Items.Find(session, filter).FirstOrDefaultAsync(token);
            if (existing is null) return new(UpdateItemOutcome.NotFound);
            if (existing.Kind != valid.Kind) return new(UpdateItemOutcome.Invalid, Errors: Error("kind", "not-allowed"));
            if (!existing.RowVersion.AsSpan().SequenceEqual(version)) return new(UpdateItemOutcome.Conflict, ItemDetail.From(existing));

            var updated = KnowledgeItemService.BuildItem(userId, valid, clock.GetUtcNow().UtcDateTime);
            updated.Id = id;
            updated.CreatedAt = existing.CreatedAt;
            updated.ClientRequestId = existing.ClientRequestId;
            updated.CollectionIds = existing.CollectionIds;
            updated.RowVersion = Guid.NewGuid().ToByteArray();
            await Items.ReplaceOneAsync(session, filter, updated, cancellationToken: token);
            return new(UpdateItemOutcome.Updated, ItemDetail.From(updated));
        }, ct);
    }

    public Task<bool> DeleteAsync(Guid userId, Guid id, CancellationToken ct) => WriteAsync(userId, async (session, token) =>
        (await Items.DeleteOneAsync(session, i => i.Id == id && i.UserId == userId, cancellationToken: token)).DeletedCount > 0, ct);

    public Task<bool> ExistsAsync(Guid userId, Guid id, CancellationToken ct) =>
        Collections.Find(c => c.UserId == userId && c.Id == id).AnyAsync(ct);

    async Task<IReadOnlyList<CollectionSummary>> IWordCollections.ListAsync(Guid userId, CancellationToken ct)
    {
        var collections = await Collections.Find(c => c.UserId == userId, new FindOptions { Collation = Alphabetical })
            .SortBy(c => c.Name).ThenBy(c => c.Id).ToListAsync(ct);
        var counts = await Items.Aggregate().Match(i => i.UserId == userId && i.Kind == ItemKind.Word)
            .Unwind(i => i.CollectionIds)
            .Group(new BsonDocument { { "_id", "$CollectionIds" }, { "count", new BsonDocument("$sum", 1) } })
            .ToListAsync(ct);
        var byId = counts.ToDictionary(row => row["_id"].AsBsonBinaryData.ToGuid(), row => row["count"].AsInt32);
        return collections.Select(c => Summary(c, byId.GetValueOrDefault(c.Id))).ToArray();
    }

    public async Task<CollectionDetail?> DetailAsync(Guid userId, Guid id, int page, int pickPage, string? search, CancellationToken ct)
    {
        var collection = await Collections.Find(c => c.Id == id && c.UserId == userId).FirstOrDefaultAsync(ct);
        if (collection is null) return null;

        var memberFilter = Words(userId, id);
        var candidateFilter = Words(userId, null) & !WordsFilter.AnyEq(i => i.CollectionIds, id);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = new BsonRegularExpression(Regex.Escape(search.Trim()), "i");
            candidateFilter &= WordsFilter.Regex(i => i.Term, pattern) | WordsFilter.Regex(i => i.Meaning, pattern);
        }
        var count = (int)await Items.CountDocumentsAsync(memberFilter, cancellationToken: ct);
        var candidateCount = (int)await Items.CountDocumentsAsync(candidateFilter, cancellationToken: ct);
        return new(Summary(collection, count),
            await CollectionPageAsync(memberFilter, count, page, ct),
            await CollectionPageAsync(candidateFilter, candidateCount, pickPage, ct));
    }

    private async Task<CollectionPage> CollectionPageAsync(FilterDefinition<KnowledgeItem> filter, int count, int requested, CancellationToken ct)
    {
        var pages = Math.Max(1, (count + CollectionPageSize - 1) / CollectionPageSize);
        var page = Math.Clamp(requested, 1, pages);
        var items = await Items.Find(filter, new FindOptions { Collation = Alphabetical }).SortBy(i => i.Term).ThenBy(i => i.Id)
            .Skip((page - 1) * CollectionPageSize).Limit(CollectionPageSize)
            .Project(i => new CollectionWord(i.Id, i.Term, i.Meaning)).ToListAsync(ct);
        return new(items, page, pages);
    }

    public Task<CollectionWrite> SaveAsync(Guid userId, Guid id, string? name, string? description, string? version, bool isNew, CancellationToken ct)
    {
        var cleaned = ItemRules.Clean(name);
        var normalized = cleaned is null ? null : ItemRules.Normalize(cleaned);
        description = ItemRules.Clean(description);
        if (id == Guid.Empty || cleaned is null || cleaned.Length > CollectionService.NameLimit
            || normalized!.Length > CollectionService.NameLimit || description?.Length > CollectionService.DescriptionLimit
            || (!isNew && string.IsNullOrWhiteSpace(version))) return Task.FromResult(CollectionWrite.Invalid);

        return WriteAsync(userId, async (session, token) =>
        {
            var collection = await Collections.Find(session, c => c.Id == id && c.UserId == userId).FirstOrDefaultAsync(token);
            if (isNew && collection is not null) return CollectionWrite.Saved;
            if (!isNew && collection is null) return CollectionWrite.NotFound;
            if (collection is not null && !string.Equals(Convert.ToBase64String(collection.RowVersion), version, StringComparison.Ordinal))
                return CollectionWrite.Stale;
            if (await Collections.Find(session, c => c.Id != id && c.UserId == userId && c.NormalizedName == normalized).AnyAsync(token))
                return CollectionWrite.Duplicate;

            var now = clock.GetUtcNow().UtcDateTime;
            collection ??= new() { Id = id, UserId = userId, CreatedAt = now };
            collection.Name = cleaned;
            collection.NormalizedName = normalized;
            collection.Description = description;
            collection.UpdatedAt = now;
            collection.RowVersion = Guid.NewGuid().ToByteArray();
            if (isNew)
                await Collections.InsertOneAsync(session, collection, cancellationToken: token);
            else
                await Collections.ReplaceOneAsync(session, c => c.Id == id && c.UserId == userId, collection, cancellationToken: token);
            return CollectionWrite.Saved;
        }, ct);
    }

    Task<CollectionWrite> IWordCollections.DeleteAsync(Guid userId, Guid id, CancellationToken ct) =>
        WriteAsync(userId, async (session, token) =>
        {
            var deleted = await Collections.DeleteOneAsync(session, c => c.Id == id && c.UserId == userId, cancellationToken: token);
            if (deleted.DeletedCount == 0) return CollectionWrite.NotFound;
            await Items.UpdateManyAsync(session, Words(userId, id), Builders<KnowledgeItem>.Update.Pull(i => i.CollectionIds, id), cancellationToken: token);
            return CollectionWrite.Saved;
        }, ct);

    public Task<CollectionWrite> SetMemberAsync(Guid userId, Guid id, Guid itemId, bool add, CancellationToken ct) =>
        WriteAsync(userId, async (session, token) =>
        {
            if (!await Collections.Find(session, c => c.Id == id && c.UserId == userId).AnyAsync(token))
                return CollectionWrite.NotFound;

            var update = Builders<KnowledgeItem>.Update;
            var changed = await Items.UpdateOneAsync(session, i => i.Id == itemId && i.UserId == userId && i.Kind == ItemKind.Word,
                add ? update.AddToSet(i => i.CollectionIds, id) : update.Pull(i => i.CollectionIds, id), cancellationToken: token);
            return changed.MatchedCount == 0 ? CollectionWrite.NotFound : CollectionWrite.Saved;
        }, ct);

    public async Task<List<PracticeWord>> PracticeWordsAsync(Guid userId, Guid? collectionId, int count, bool ordered, CancellationToken ct)
    {
        var filter = Words(userId, collectionId) & WordsFilter.Where(i => i.Meaning != null && i.Meaning != "");
        var items = ordered
            ? await Items.Find(filter, new FindOptions { Collation = Alphabetical }).SortBy(i => i.Term).ThenBy(i => i.Id).Limit(count).ToListAsync(ct)
            : await Items.Aggregate().Match(filter).Sample(count).ToListAsync(ct);
        return items.Select(i =>
        {
            var example = i.Examples.MinBy(e => e.SortOrder);
            return new PracticeWord(i.Id, i.Term, i.Meaning!, i.PartOfSpeech,
                example is null ? null : new PracticeExample(example.Text, example.Translation));
        }).ToList();
    }

    public async Task<WordExport> ExportWordsAsync(Guid userId, CancellationToken ct)
    {
        var collections = await Collections.Find(c => c.UserId == userId).SortBy(c => c.CreatedAt).ToListAsync(ct);
        var words = await Items.Find(Words(userId, null)).ToListAsync(ct);
        return new([.. collections.Select(c => new ExportedWordGroup(c.Id, c.Name, c.CreatedAt))],
            [.. words.Select(w => new ExportedWord(w.Id, w.Term, w.Meaning, w.Ipa, w.PartOfSpeech, w.Note,
                [.. w.Examples.OrderBy(e => e.SortOrder).Select(e => new ExampleView(e.Text, e.Translation))], w.CollectionIds, w.CreatedAt))]);
    }

    public async Task<IReadOnlyList<ExportedGrammar>> ExportGrammarAsync(Guid userId, CancellationToken ct) =>
        [.. (await Items.Find(i => i.UserId == userId && i.Kind == ItemKind.Grammar).SortByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id).ToListAsync(ct))
            .Select(g => new ExportedGrammar(g.Id, g.Term, g.Formula ?? "", g.Meaning,
                [.. g.Examples.OrderBy(e => e.SortOrder).Select(e => new ExampleView(e.Text, e.Translation))]))];

    private static Dictionary<string, string> Error(string field, string reason) => new() { [field] = reason };
    private static CollectionSummary Summary(WordCollection collection, int count) =>
        new(collection.Id, collection.Name, collection.Description, count, Convert.ToBase64String(collection.RowVersion));
    private static ItemSummary Summary(KnowledgeItem item) =>
        new(item.Id, ItemRules.KindName(item.Kind), item.Term, item.Meaning, item.Formula, item.PartOfSpeech, item.Ipa, item.CreatedAt);
}
