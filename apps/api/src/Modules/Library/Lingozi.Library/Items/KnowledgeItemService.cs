using Lingozi.Library.Collections;
using Lingozi.Library.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Lingozi.Library.Items;

/// <summary>FR-LIB-ITEM-001 (create), and the minimum reads the web app needs to show what was saved (list: FR-LIB-ITEM-003, detail: FR-LIB-ITEM-004).</summary>
public sealed class KnowledgeItemService(LibraryDbContext db, TimeProvider clock) : IKnowledgeItems
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 50;

    /// <summary>US-LIB-02 AC-05: the dialog lists at most this many similar items.</summary>
    public const int MaxSimilarItems = 5;

    /// <summary>Creates a word or grammar item with its examples in one transaction (BR-LIB-001, 005, 008).</summary>
    public async Task<CreateItemResult> CreateAsync(Guid userId, KnowledgeItemInput? input, CancellationToken ct)
    {
        var (valid, errors) = ItemValidator.Validate(input);
        if (valid is not null && valid.ClientRequestId is null)
        {
            errors["clientRequestId"] = "required";
            valid = null;
        }
        if (valid is null)
        {
            return new CreateItemResult(CreateItemOutcome.Invalid, Errors: errors);
        }

        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await UserLock.AcquireAsync(db, userId, token);

            var existing = await db.Items.AsNoTracking().Include(i => i.Examples)
                .FirstOrDefaultAsync(i => i.UserId == userId && i.ClientRequestId == valid.ClientRequestId, token);
            if (existing is not null)
            {
                await transaction.CommitAsync(token);
                return new CreateItemResult(CreateItemOutcome.Existing, ItemDetail.From(existing));
            }

            var collectionId = input?.CollectionId.GetValueOrDefault() ?? Guid.Empty;
            if (valid.Kind == ItemKind.Word)
            {
                if (collectionId == Guid.Empty)
                {
                    return new CreateItemResult(CreateItemOutcome.Invalid, Errors: new Dictionary<string, string> { ["collectionId"] = "required" });
                }
                if (!await db.Collections.AnyAsync(c => c.UserId == userId && c.Id == collectionId, token))
                {
                    return new CreateItemResult(CreateItemOutcome.Invalid, Errors: new Dictionary<string, string> { ["collectionId"] = "invalid" });
                }
            }

            if (await db.Items.CountAsync(i => i.UserId == userId, token) >= ItemRules.MaxItemsPerUser)
            {
                await transaction.CommitAsync(token);
                return new CreateItemResult(CreateItemOutcome.LimitReached);
            }

            var item = AddItem(userId, valid, collectionId);
            await db.SaveChangesAsync(token);
            await transaction.CommitAsync(token);
            return new CreateItemResult(CreateItemOutcome.Created, ItemDetail.From(item));
        }, ct);
    }

    public const int MaxBatchWords = 50;

    public async Task<CreateWordBatchResult> CreateWordBatchAsync(Guid userId, WordBatchInput input, CancellationToken ct)
    {
        var (words, requestIds, errors) = ValidateBatch(input);
        if (errors.Count > 0) return new(errors);

        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await UserLock.AcquireAsync(db, userId, token);

            if (!await db.Collections.AnyAsync(c => c.Id == input.CollectionId && c.UserId == userId, token))
            {
                return new CreateWordBatchResult(new Dictionary<string, string> { ["collectionId"] = "invalid" });
            }

            var existing = await db.Items.Where(i => i.UserId == userId && i.ClientRequestId != null
                && requestIds.Contains(i.ClientRequestId.Value)).Select(i => i.Id).ToListAsync(token);
            if (existing.Count > 0)
            {
                var linked = await db.CollectionItems.CountAsync(i => i.UserId == userId && i.CollectionId == input.CollectionId
                    && existing.Contains(i.ItemId), token);
                return linked == words.Count
                    ? new CreateWordBatchResult()
                    : new CreateWordBatchResult(new Dictionary<string, string> { ["items"] = "invalid" });
            }

            if (await db.Items.CountAsync(i => i.UserId == userId, token) > ItemRules.MaxItemsPerUser - words.Count)
            {
                return new CreateWordBatchResult(LimitReached: true);
            }

            foreach (var word in words)
            {
                AddItem(userId, word, input.CollectionId);
            }
            await db.SaveChangesAsync(token);
            await transaction.CommitAsync(token);
            return new CreateWordBatchResult();
        }, ct);
    }

    internal static (List<ValidItem> Words, HashSet<Guid> RequestIds, Dictionary<string, string> Errors) ValidateBatch(WordBatchInput input)
    {
        var words = new List<ValidItem>();
        var requestIds = new HashSet<Guid>();
        var errors = new Dictionary<string, string>();
        if (input.CollectionId == Guid.Empty)
        {
            errors["collectionId"] = "required";
        }

        if (input.Items is not { Count: > 0 and <= MaxBatchWords } items)
        {
            errors["items"] = "invalid";
            return (words, requestIds, errors);
        }

        for (var index = 0; index < items.Count; index++)
        {
            var row = items[index];
            var (word, rowErrors) = ItemValidator.Validate(row is null ? null : row with { Kind = "word" });
            foreach (var (name, reason) in rowErrors)
            {
                errors[$"items[{index}].{name}"] = reason;
            }

            if (word?.ClientRequestId is { } id)
            {
                if (!requestIds.Add(id))
                {
                    errors[$"items[{index}].clientRequestId"] = "invalid";
                }
                words.Add(word);
            }
        }

        return (words, requestIds, errors);
    }

    private KnowledgeItem AddItem(Guid userId, ValidItem valid, Guid collectionId)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var item = BuildItem(userId, valid, now);
        db.Items.Add(item);
        if (valid.Kind == ItemKind.Word)
        {
            db.CollectionItems.Add(new CollectionItem { CollectionId = collectionId, ItemId = item.Id, UserId = userId, AddedAt = now });
        }
        return item;
    }

    internal static KnowledgeItem BuildItem(Guid userId, ValidItem valid, DateTime now)
    {
        var item = new KnowledgeItem
        {
            Id = Guid.CreateVersion7(),
            UserId = userId,
            Kind = valid.Kind,
            Term = valid.Term,
            NormalizedTerm = ItemRules.Normalize(valid.Term),
            Meaning = valid.Meaning,
            Formula = valid.Formula,
            PartOfSpeech = valid.PartOfSpeech,
            Ipa = valid.Ipa,
            IpaSource = valid.IpaSourceValue,
            Note = valid.Note,
            ClientRequestId = valid.ClientRequestId,
            CreatedAt = now,
            UpdatedAt = now,
        };
        item.SearchText = ItemRules.ToSearchText(
            [item.Term, item.Formula, item.Meaning, item.PartOfSpeech, item.Note, .. valid.Examples.SelectMany(e => new[] { e.Text, e.Translation })]);
        for (var i = 0; i < valid.Examples.Count; i++)
        {
            item.Examples.Add(new ItemExample
            {
                Id = Guid.CreateVersion7(),
                UserId = userId,
                Text = valid.Examples[i].Text!,
                Translation = valid.Examples[i].Translation,
                SortOrder = (short)i,
            });
        }

        return item;
    }

    public Task<List<OwnMeaning>> OwnMeaningsAsync(Guid userId, ItemKind kind, string normalized, CancellationToken ct)
    {
        var hash = ItemRules.HashNormalized(normalized);
        return db.Items.AsNoTracking()
            .Where(i => i.UserId == userId && i.Kind == kind && i.NormalizedTermHash == hash && i.NormalizedTerm == normalized && i.Meaning != null)
            .OrderByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id).Take(50).Select(i => new OwnMeaning(i.Meaning!, i.PartOfSpeech)).ToListAsync(ct);
    }

    /// <summary>One page of the user's items of one kind, newest first (BR-LIB-011). <paramref name="page"/> ≥ 1 and <paramref name="pageSize"/> 1–50 are checked by the caller via <see cref="TryNormalizePaging"/>.</summary>
    public async Task<ItemPage> ListAsync(Guid userId, ItemKind kind, int page, int pageSize, CancellationToken ct)
    {
        var query = db.Items.AsNoTracking().Where(i => i.UserId == userId && i.Kind == kind);
        var total = await query.CountAsync(ct);
        var rows = await query
            .OrderByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(i => new { i.Id, i.Kind, i.Term, i.Meaning, i.Formula, i.PartOfSpeech, i.Ipa, i.CreatedAt })
            .ToListAsync(ct);
        return new ItemPage(
            [.. rows.Select(r => new ItemSummary(r.Id, ItemRules.KindName(r.Kind), r.Term, r.Meaning, r.Formula, r.PartOfSpeech, r.Ipa, DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc)))],
            page,
            pageSize,
            total);
    }

    /// <summary>
    /// FR-LIB-ITEM-002 (US-LIB-02): the user's own items of one kind whose normalized term equals the given term (BR-LIB-003).
    /// Advisory only: nothing is blocked or merged here. Other users' items are never considered (BR-LIB-014).
    /// </summary>
    public async Task<SimilarItemsResponse> FindSimilarAsync(Guid userId, ItemKind kind, string? term, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(term))
        {
            return new SimilarItemsResponse([], 0);
        }

        var normalized = ItemRules.Normalize(term);
        var hash = ItemRules.HashNormalized(normalized);
        var query = db.Items.AsNoTracking()
            .Where(i => i.UserId == userId && i.Kind == kind && i.NormalizedTermHash == hash && i.NormalizedTerm == normalized);
        var total = await query.CountAsync(ct);
        var rows = await query
            .OrderByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id)
            .Take(MaxSimilarItems)
            .Select(i => new { i.Id, i.Kind, i.Term, i.Meaning, i.Formula, i.PartOfSpeech, i.Ipa, i.CreatedAt })
            .ToListAsync(ct);
        return new SimilarItemsResponse(
            [.. rows.Select(r => new ItemSummary(r.Id, ItemRules.KindName(r.Kind), r.Term, r.Meaning, r.Formula, r.PartOfSpeech, r.Ipa, DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc)))],
            total);
    }

    /// <summary>
    /// FR-LIB-ITEM-005 (US-LIB-05): replaces the item's fields and examples if <paramref name="input"/>.Version is still current
    /// (BR-LIB-007). The kind cannot change (BR-LIB-002). The update and the example replacement run in one transaction under the user lock.
    /// </summary>
    public async Task<UpdateItemResult> UpdateAsync(Guid userId, Guid id, KnowledgeItemInput? input, CancellationToken ct)
    {
        var errors = new Dictionary<string, string>();
        byte[]? version = null;
        if (string.IsNullOrWhiteSpace(input?.Version))
        {
            errors["version"] = "required";
        }
        else
        {
            try
            {
                version = Convert.FromBase64String(input.Version);
            }
            catch (FormatException)
            {
                errors["version"] = "invalid";
            }
        }

        var (valid, validationErrors) = ItemValidator.Validate(input, requireClientRequestId: false);
        foreach (var error in validationErrors)
        {
            errors[error.Key] = error.Value;
        }

        if (errors.Count > 0 || valid is null || version is null)
        {
            return new UpdateItemResult(UpdateItemOutcome.Invalid, Errors: errors);
        }

        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await UserLock.AcquireAsync(db, userId, token);

            var existing = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id && i.UserId == userId, token);
            if (existing is null)
            {
                await transaction.CommitAsync(token);
                return new UpdateItemResult(UpdateItemOutcome.NotFound);
            }

            if (valid.Kind != existing.Kind)
            {
                await transaction.CommitAsync(token);
                return new UpdateItemResult(UpdateItemOutcome.Invalid, Errors: new Dictionary<string, string> { ["kind"] = "not-allowed" });
            }

            var now = clock.GetUtcNow().UtcDateTime;
            var normalized = ItemRules.Normalize(valid.Term);
            var searchText = ItemRules.ToSearchText(
                [valid.Term, valid.Formula, valid.Meaning, valid.PartOfSpeech, valid.Note, .. valid.Examples.SelectMany(e => new[] { e.Text, e.Translation })]);

            // The compare-and-set: the row only changes if the version the client read is still the current one.
            var updated = await db.Items
                .Where(i => i.Id == id && i.UserId == userId && i.RowVersion == version)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(i => i.Term, valid.Term)
                    .SetProperty(i => i.NormalizedTerm, normalized)
                    .SetProperty(i => i.Meaning, valid.Meaning)
                    .SetProperty(i => i.Formula, valid.Formula)
                    .SetProperty(i => i.PartOfSpeech, valid.PartOfSpeech)
                    .SetProperty(i => i.Ipa, valid.Ipa)
                            .SetProperty(i => i.IpaSource, valid.IpaSourceValue)
                    .SetProperty(i => i.Note, valid.Note)
                    .SetProperty(i => i.SearchText, searchText)
                    .SetProperty(i => i.UpdatedAt, now), token);

            if (updated == 0)
            {
                // Someone saved in between: report the current state and write nothing (ERR-LIB-409-01).
                var current = await GetAsync(userId, id, token);
                await transaction.CommitAsync(token);
                return current is null
                    ? new UpdateItemResult(UpdateItemOutcome.NotFound)
                    : new UpdateItemResult(UpdateItemOutcome.Conflict, current);
            }

            await db.Examples.Where(e => e.ItemId == id && e.UserId == userId).ExecuteDeleteAsync(token);
            for (var i = 0; i < valid.Examples.Count; i++)
            {
                db.Examples.Add(new ItemExample
                {
                    Id = Guid.CreateVersion7(),
                    ItemId = id,
                    UserId = userId,
                    Text = valid.Examples[i].Text!,
                    Translation = valid.Examples[i].Translation,
                    SortOrder = (short)i,
                });
            }

            await db.SaveChangesAsync(token);
            var saved = await GetAsync(userId, id, token);
            await transaction.CommitAsync(token);
            return new UpdateItemResult(UpdateItemOutcome.Updated, saved);
        }, ct);
    }

    /// <summary>
    /// FR-LIB-ITEM-006 (US-LIB-06): hard-deletes the item and its examples in one transaction (BR-LIB-009). Returns false when the item
    /// does not exist or belongs to someone else (BR-LIB-006); the answer is the same in both cases.
    /// </summary>
    public async Task<bool> DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async token =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(token);
            await UserLock.AcquireAsync(db, userId, token);
            // The examples go too: the composite foreign key cascades, and the explicit delete keeps the rule visible here.
            await db.Examples.Where(e => e.ItemId == id && e.UserId == userId).ExecuteDeleteAsync(token);
            var deleted = await db.Items.Where(i => i.Id == id && i.UserId == userId).ExecuteDeleteAsync(token);
            await transaction.CommitAsync(token);
            return deleted > 0;
        }, ct);
    }

    /// <summary>BR-LIB-011: <c>page</c> ≥ 1 (default 1), <c>pageSize</c> 1–50 (default 20; larger is capped at 50).</summary>
    public static bool TryNormalizePaging(int? page, int? pageSize, out int normalizedPage, out int normalizedPageSize)
    {
        normalizedPage = page ?? 1;
        normalizedPageSize = Math.Min(pageSize ?? DefaultPageSize, MaxPageSize);
        return normalizedPage >= 1 && normalizedPageSize >= 1;
    }

    /// <summary>The item, or null when it does not exist or belongs to someone else (BR-LIB-006).</summary>
    public async Task<ItemDetail?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var item = await db.Items.AsNoTracking().Include(i => i.Examples)
            .FirstOrDefaultAsync(i => i.Id == id && i.UserId == userId, ct);
        return item is null ? null : ItemDetail.From(item);
    }
}
