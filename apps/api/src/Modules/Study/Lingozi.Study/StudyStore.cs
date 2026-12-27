using System.Text.Json;
using System.Text.Json.Nodes;
using Lingozi.Library.Items;
using Lingozi.Mongo;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;

namespace Lingozi.Study;

/// <summary>Word sets, words and learning progress of each account (ADR 0009). MongoDB only.</summary>
public sealed class StudyStore(MongoStorage storage, IWordExport library, TimeProvider clock) : IAccountData
{
    private const int RememberedRequests = 20;
    private const int SharedRows = 60;

    /// <summary>Compares words without upper and lower case but with accents. The index and the query must both use it.</summary>
    private static readonly Collation TermCollation = new("en", strength: CollationStrength.Secondary);

    private IMongoCollection<ProfileDocument> Profiles => storage.Database.GetCollection<ProfileDocument>("studyProfiles");
    private IMongoCollection<SetDocument> Sets => storage.Database.GetCollection<SetDocument>("studySets");
    private IMongoCollection<WordDocument> Words => storage.Database.GetCollection<WordDocument>("studyWords");

    private IMongoCollection<Owned<StudyGrammar>> Grammar => storage.Database.GetCollection<Owned<StudyGrammar>>("studyGrammar");
    private IMongoCollection<Owned<StudyMistake>> Mistakes => storage.Database.GetCollection<Owned<StudyMistake>>("studyMistakes");

    public async Task InitializeAsync(CancellationToken ct)
    {
        await Sets.Indexes.CreateOneAsync(new CreateIndexModel<SetDocument>(Builders<SetDocument>.IndexKeys.Ascending(s => s.UserId)), cancellationToken: ct);
        await Grammar.Indexes.CreateOneAsync(new CreateIndexModel<Owned<StudyGrammar>>(Builders<Owned<StudyGrammar>>.IndexKeys.Ascending(g => g.UserId)), cancellationToken: ct);
        await Mistakes.Indexes.CreateOneAsync(new CreateIndexModel<Owned<StudyMistake>>(Builders<Owned<StudyMistake>>.IndexKeys.Ascending(m => m.UserId)), cancellationToken: ct);
        await Words.Indexes.CreateOneAsync(new CreateIndexModel<WordDocument>(
            Builders<WordDocument>.IndexKeys.Ascending(w => w.UserId).Ascending(w => w.Data.Set)), cancellationToken: ct);
        await Words.Indexes.CreateOneAsync(new CreateIndexModel<WordDocument>(
            Builders<WordDocument>.IndexKeys.Ascending(w => w.Data.En).Descending(w => w.Data.Created),
            new CreateIndexOptions { Name = "term", Collation = TermCollation }), cancellationToken: ct);
    }

    /// <summary>Meanings and examples that other learners saved for this word. <paramref name="mayShare"/> leaves out accounts, such as blocked ones.</summary>
    public async Task<SharedWords> SharedAsync(Guid userId, string? term, Func<Guid, CancellationToken, Task<bool>> mayShare, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(mayShare);
        var key = string.Join(' ', (term ?? "").Replace('\u2019', '\'').Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        if (key.Length is 0 or > StudyRules.TermMax) return SharedWords.None;

        string[] spellings = [key, key.Replace('\'', '\u2019')];
        var saved = await Words.Find(w => spellings.Contains(w.Data.En) && w.UserId != userId, new FindOptions { Collation = TermCollation })
            .SortByDescending(w => w.Data.Created).Limit(SharedRows).ToListAsync(ct);
        var users = saved.Select(w => w.UserId).Distinct().ToList();
        var allowed = await Task.WhenAll(users.Select(id => mayShare(id, ct)));
        var sharing = users.Where((_, i) => allowed[i]).ToHashSet();
        return SharedWordRules.Choose([.. saved.Where(w => sharing.Contains(w.UserId)).Select(w => (w.UserId, w.Data))]);
    }

    /// <summary>The account's data, or null when it is still at <paramref name="since"/>. The first call copies the words of the earlier library.</summary>
    public async Task<StudySnapshot?> LoadAsync(Guid userId, string? email, long? since, CancellationToken ct)
    {
        var profile = await Profiles.Find(p => p.Id == userId).FirstOrDefaultAsync(ct) ?? await StartAsync(userId, ct);
        if (profile.Version == since) return null;

        while (true)
        {
            var sets = await Sets.Find(s => s.UserId == userId).ToListAsync(ct);
            var words = await Words.Find(w => w.UserId == userId).ToListAsync(ct);
            var grammar = await Grammar.Find(g => g.UserId == userId).ToListAsync(ct);
            var mistakes = await Mistakes.Find(m => m.UserId == userId).ToListAsync(ct);
            var after = await Profiles.Find(p => p.Id == userId).FirstAsync(ct);
            // Another device saved while this was reading: read again so the parts belong together.
            if (after.Version != profile.Version)
            {
                profile = after;
                continue;
            }

            return new StudySnapshot(userId, email, profile.Version, profile.Data is null ? null : StudyJson.ToJson(profile.Data),
                [.. sets.Select(s => s.Data).OrderBy(s => s.Created)], [.. words.Select(w => w.Data).OrderBy(w => w.Created)],
                [.. grammar.Select(g => g.Data)], [.. mistakes.Select(m => m.Data).OrderByDescending(m => m.Last)]);
        }
    }

    /// <summary>Every grammar item of the account with its examples, so the web app can make exercises from them.</summary>
    public Task<IReadOnlyList<ExportedGrammar>> GrammarAsync(Guid userId, CancellationToken ct) => library.ExportGrammarAsync(userId, ct);

    /// <summary>Counts for the admin statistics. No word, meaning or note leaves this method.</summary>
    public async Task<IReadOnlyDictionary<Guid, StudySummary>> SummariesAsync(CancellationToken ct)
    {
        var profiles = await Profiles.Find(Builders<ProfileDocument>.Filter.Empty)
            .Project<ProfileDocument>(Builders<ProfileDocument>.Projection.Include("Data.days").Include("Data.name")).ToListAsync(ct);
        var sets = (await Sets.Aggregate().Group(s => s.UserId, g => new { User = g.Key, Count = g.Count() }).ToListAsync(ct)).ToDictionary(g => g.User, g => g.Count);
        var words = (await Words.Aggregate()
            .Group(w => w.UserId, g => new { User = g.Key, Count = g.Count(), Learned = g.Sum(w => w.Data.Lv >= StudyRules.LearnedLevel ? 1 : 0) })
            .ToListAsync(ct)).ToDictionary(g => g.User);
        return profiles.ToDictionary(p => p.Id, p => new StudySummary(
            StudyDays.Name(p.Data), StudyDays.Read(p.Data), sets.GetValueOrDefault(p.Id),
            words.GetValueOrDefault(p.Id)?.Count ?? 0, words.GetValueOrDefault(p.Id)?.Learned ?? 0));
    }

    public Task<StudyWrite> SaveAsync(Guid userId, StudyChanges changes, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(changes);
        if (!StudyRules.IsValid(changes)) return Task.FromResult(new StudyWrite(StudyWriteOutcome.Invalid));

        return WriteAsync(userId, async (session, token) =>
        {
            var profile = await Profiles.Find(session, p => p.Id == userId).FirstOrDefaultAsync(token);
            if (profile?.Recent.Find(r => r.Id == changes.RequestId) is { } done) return new StudyWrite(StudyWriteOutcome.Saved, done.Version);
            if (profile is null || profile.Version != changes.BaseVersion) return new StudyWrite(StudyWriteOutcome.Stale);

            var changedSets = changes.Sets ?? [];
            var changedWords = changes.Words ?? [];
            var removedSets = (changes.RemovedSets ?? []).ToHashSet(StringComparer.Ordinal);
            var removedWords = (changes.RemovedWords ?? []).ToHashSet(StringComparer.Ordinal);

            // Everything is checked before the first write, so a refused request changes nothing.
            var setIds = (await Sets.Find(session, s => s.UserId == userId).Project(s => s.Data.Id).ToListAsync(token)).ToHashSet(StringComparer.Ordinal);
            setIds.ExceptWith(removedSets);
            setIds.UnionWith(changedSets.Select(s => s.Id));
            if (!changedWords.All(w => setIds.Contains(w.Set))) return new StudyWrite(StudyWriteOutcome.Invalid);

            var stored = await Words.Find(session, w => w.UserId == userId).Project(w => new { w.Data.Id, w.Data.Set }).ToListAsync(token);
            var wordIds = stored.Where(w => !removedWords.Contains(w.Id) && !removedSets.Contains(w.Set)).Select(w => w.Id).ToHashSet(StringComparer.Ordinal);
            wordIds.UnionWith(changedWords.Select(w => w.Id));
            if (setIds.Count > StudyRules.MaxSets || wordIds.Count > StudyRules.MaxWords) return new StudyWrite(StudyWriteOutcome.LimitReached);
            if (!await FitsAsync(Grammar, session, userId, (changes.Grammar ?? []).Select(g => g.Id), changes.RemovedGrammar, StudyRules.MaxGrammar, token)
                || !await FitsAsync(Mistakes, session, userId, (changes.Mistakes ?? []).Select(m => m.Id), changes.RemovedMistakes, StudyRules.MaxMistakes, token))
                return new StudyWrite(StudyWriteOutcome.LimitReached);

            if (removedWords.Count > 0)
                await Words.DeleteManyAsync(session, w => w.UserId == userId && removedWords.Contains(w.Data.Id), cancellationToken: token);
            if (removedSets.Count > 0)
            {
                await Words.DeleteManyAsync(session, w => w.UserId == userId && removedSets.Contains(w.Data.Set), cancellationToken: token);
                await Sets.DeleteManyAsync(session, s => s.UserId == userId && removedSets.Contains(s.Data.Id), cancellationToken: token);
            }

            await PutAsync(session, userId, changedSets, changedWords, token);
            await ReplaceAsync(Grammar, session, userId, changes.Grammar ?? [], g => g.Id, changes.RemovedGrammar, token);
            await ReplaceAsync(Mistakes, session, userId, changes.Mistakes ?? [], m => m.Id, changes.RemovedMistakes, token);
            profile.Version++;
            if (changes.Profile is { } data) profile.Data = StudyJson.ToBson(data).AsBsonDocument;
            profile.UpdatedAt = clock.GetUtcNow().UtcDateTime;
            profile.Recent.Add(new RecentRequest(changes.RequestId, profile.Version));
            if (profile.Recent.Count > RememberedRequests) profile.Recent.RemoveAt(0);
            await Profiles.ReplaceOneAsync(session, p => p.Id == userId, profile, cancellationToken: token);
            return new StudyWrite(StudyWriteOutcome.Saved, profile.Version);
        }, ct);
    }

    public Task DeleteAccountDataAsync(Guid userId, CancellationToken ct) => WriteAsync(userId, async (session, token) =>
    {
        await Words.DeleteManyAsync(session, w => w.UserId == userId, cancellationToken: token);
        await Sets.DeleteManyAsync(session, s => s.UserId == userId, cancellationToken: token);
        await Grammar.DeleteManyAsync(session, g => g.UserId == userId, cancellationToken: token);
        await Mistakes.DeleteManyAsync(session, m => m.UserId == userId, cancellationToken: token);
        return await Profiles.DeleteOneAsync(session, p => p.Id == userId, cancellationToken: token);
    }, ct);

    private Task<ProfileDocument> StartAsync(Guid userId, CancellationToken ct) => WriteAsync(userId, async (session, token) =>
    {
        if (await Profiles.Find(session, p => p.Id == userId).FirstOrDefaultAsync(token) is { } existing) return existing;

        var (sets, words) = LibraryImport.Convert(await library.ExportWordsAsync(userId, token));
        await PutAsync(session, userId, sets, words, token);
        var profile = new ProfileDocument { Id = userId, Version = 1, UpdatedAt = clock.GetUtcNow().UtcDateTime };
        await Profiles.InsertOneAsync(session, profile, cancellationToken: token);
        return profile;
    }, ct);

    private async Task PutAsync(IClientSessionHandle session, Guid userId, IReadOnlyList<StudySet> sets, IReadOnlyList<StudyWord> words, CancellationToken ct)
    {
        if (sets.Count > 0)
            await Sets.BulkWriteAsync(session, sets.Select(s => Put(new SetDocument { Id = Key(userId, s.Id), UserId = userId, Data = s }, d => d.Id)), cancellationToken: ct);
        if (words.Count > 0)
            await Words.BulkWriteAsync(session, words.Select(w => Put(new WordDocument { Id = Key(userId, w.Id), UserId = userId, Data = w }, d => d.Id)), cancellationToken: ct);
    }

    private static async Task<bool> FitsAsync<T>(
        IMongoCollection<Owned<T>> collection, IClientSessionHandle session, Guid userId,
        IEnumerable<string> changed, IReadOnlyList<string>? removed, int max, CancellationToken ct)
    {
        var keys = changed.Select(id => Key(userId, id)).ToList();
        if (keys.Count == 0) return true;
        var touched = keys.Concat((removed ?? []).Select(id => Key(userId, id))).ToList();
        var others = await collection.CountDocumentsAsync(session, d => d.UserId == userId && !touched.Contains(d.Id), cancellationToken: ct);
        return others + keys.Count <= max;
    }

    private static async Task ReplaceAsync<T>(
        IMongoCollection<Owned<T>> collection, IClientSessionHandle session, Guid userId,
        IReadOnlyList<T> changed, Func<T, string> id, IReadOnlyList<string>? removed, CancellationToken ct)
    {
        if (removed is { Count: > 0 })
        {
            var gone = removed.Select(r => Key(userId, r)).ToList();
            await collection.DeleteManyAsync(session, d => gone.Contains(d.Id), cancellationToken: ct);
        }

        if (changed.Count > 0)
            await collection.BulkWriteAsync(session, changed.Select(c => Put(new Owned<T> { Id = Key(userId, id(c)), UserId = userId, Data = c }, d => d.Id)), cancellationToken: ct);
    }

    private static ReplaceOneModel<T> Put<T>(T document, Func<T, string> id) => new(Builders<T>.Filter.Eq("_id", id(document)), document) { IsUpsert = true };

    // The account is part of the key, so an id made by one browser can never reach another account's document.
    private static string Key(Guid userId, string id) => $"{userId:N}/{id}";

    private Task<T> WriteAsync<T>(Guid userId, Func<IClientSessionHandle, CancellationToken, Task<T>> write, CancellationToken ct) =>
        storage.WriteAsync($"study:{userId:D}", write, ct);

    private sealed record RecentRequest(Guid Id, long Version);

    [BsonIgnoreExtraElements]
    private sealed class ProfileDocument
    {
        public Guid Id { get; set; }
        public long Version { get; set; }
        public BsonDocument? Data { get; set; }
        public DateTime UpdatedAt { get; set; }
        public List<RecentRequest> Recent { get; set; } = [];
    }

    [BsonIgnoreExtraElements]
    private sealed class SetDocument
    {
        public string Id { get; set; } = string.Empty;
        public Guid UserId { get; set; }
        public StudySet Data { get; set; } = null!;
    }

    /// <summary>One document of an account. New kinds of study data use this shape.</summary>
    [BsonIgnoreExtraElements]
    private sealed class Owned<T>
    {
        public string Id { get; set; } = string.Empty;
        public Guid UserId { get; set; }
        public T Data { get; set; } = default!;
    }

    [BsonIgnoreExtraElements]
    private sealed class WordDocument
    {
        public string Id { get; set; } = string.Empty;
        public Guid UserId { get; set; }
        public StudyWord Data { get; set; } = null!;
    }
}

/// <summary>Plain JSON ↔ BSON. Unlike <c>BsonDocument.Parse</c> it gives no meaning to keys such as <c>$oid</c>.</summary>
internal static class StudyJson
{
    public static BsonValue ToBson(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.Object => new BsonDocument(value.EnumerateObject().Select(p => new BsonElement(p.Name, ToBson(p.Value)))),
        JsonValueKind.Array => new BsonArray(value.EnumerateArray().Select(ToBson)),
        JsonValueKind.String => value.GetString()!,
        JsonValueKind.Number => value.TryGetInt64(out var whole) ? whole : value.GetDouble(),
        JsonValueKind.True => true,
        JsonValueKind.False => false,
        _ => BsonNull.Value,
    };

    public static JsonElement ToJson(BsonDocument document) => JsonSerializer.SerializeToElement(Node(document));

    private static JsonNode? Node(BsonValue value) => value switch
    {
        BsonDocument document => new JsonObject(document.Select(e => KeyValuePair.Create(e.Name, Node(e.Value)))),
        BsonArray array => new JsonArray([.. array.Select(Node)]),
        BsonString text => JsonValue.Create(text.Value),
        BsonInt64 whole => JsonValue.Create(whole.Value),
        BsonInt32 whole => JsonValue.Create(whole.Value),
        BsonDouble number => JsonValue.Create(number.Value),
        BsonBoolean flag => JsonValue.Create(flag.Value),
        _ => null,
    };
}
