using System.Net;
using System.Text.Json;
using Lingozi.Mongo;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Bson;

namespace Lingozi.Api.IntegrationTests;

/// <summary>ADR 0009: word sets, words and progress of each account are kept in MongoDB.</summary>
public sealed class StudyTests(MongoApiFactory factory) : IClassFixture<MongoApiFactory>
{
    private static readonly string[] FirstSet = ["s1"];
    private static readonly string[] SecondGrammar = ["g2"];
    private static readonly string[] SecondMistake = ["m2"];
    private static readonly string[] ThirdWord = ["c"];

    private static Dictionary<string, object?> Word(string id, string set = "s1", string en = "borrow", string vi = "mượn") => new()
    {
        ["id"] = id, ["set"] = set, ["en"] = en, ["vi"] = vi, ["ipa"] = "/ˈbɒrəʊ/", ["pos"] = "verb", ["ex"] = "", ["exVi"] = "", ["note"] = "", ["pic"] = "📚",
        ["lv"] = 2, ["due"] = 9_000_000_000_000_000, ["ok"] = 3, ["bad"] = 1, ["created"] = 1_700_000_000_000, ["last"] = 0,
    };

    private static Dictionary<string, object?> Set(string id = "s1", string name = "Từ của tôi") =>
        new() { ["id"] = id, ["name"] = name, ["folder"] = "", ["color"] = "#f6b52e", ["created"] = 1_700_000_000_000 };

    private static Dictionary<string, object?> Changes(SignedInClient me, long version, params (string Key, object? Value)[] parts)
    {
        var body = new Dictionary<string, object?> { ["requestId"] = Guid.NewGuid(), ["account"] = me.UserId, ["baseVersion"] = version };
        foreach (var (key, value) in parts) body[key] = value;
        return body;
    }

    private static Task<HttpResponseMessage> SaveAsync(SignedInClient me, object body, bool withToken = true) =>
        me.SendAsync(HttpMethod.Post, "/api/study/changes", body, withToken);

    private static async Task<JsonElement> LoadAsync(SignedInClient me)
    {
        using var response = await me.SendAsync(HttpMethod.Get, "/api/study", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.JsonAsync();
    }

    private static async Task RefusedAsync(SignedInClient me, object body, HttpStatusCode status, string code)
    {
        using var response = await SaveAsync(me, body);
        Assert.Equal(status, response.StatusCode);
        Assert.Equal(code, await response.ProblemCodeAsync());
    }

    [Fact]
    public async Task SavedWordsAndProgressComeBackOnAnotherDeviceButNotInAnotherAccount()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory, email);
        var empty = await LoadAsync(me);
        Assert.Equal(JsonValueKind.Null, empty.GetProperty("profile").ValueKind);
        Assert.Equal(1, empty.GetProperty("version").GetInt64());

        var profile = new { coins = 25, days = new Dictionary<string, object> { ["2026-12-26"] = new { n = 4, ok = 3 } }, best = new Dictionary<string, int> { ["o.k"] = 1 }, cfg = new { rate = 0.9, online = true }, drafts = (string?)null };
        using (var saved = await SaveAsync(me, Changes(me, 1, ("profile", profile), ("sets", new[] { Set() }), ("words", new[] { Word("w1"), Word("w2", en: "lend") }))))
        {
            Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
            Assert.Equal(2, (await saved.JsonAsync()).GetProperty("version").GetInt64());
        }

        using var phone = await SignedInClient.CreateWithAnyCodeAsync(factory, email);
        var loaded = await LoadAsync(phone);
        Assert.Equal(email, loaded.GetProperty("email").GetString());
        Assert.Equal(JsonSerializer.Serialize(profile), loaded.GetProperty("profile").GetRawText());
        Assert.Equal("Từ của tôi", loaded.GetProperty("sets")[0].GetProperty("name").GetString());
        var word = loaded.GetProperty("words").EnumerateArray().Single(w => w.GetProperty("id").GetString() == "w1");
        Assert.Equal("mượn", word.GetProperty("vi").GetString());
        Assert.Equal(9_000_000_000_000_000, word.GetProperty("due").GetInt64());
        Assert.Equal(2, word.GetProperty("lv").GetInt32());

        using var other = await SignedInClient.CreateWithAnyCodeAsync(factory);
        // The same ids in another account are other documents.
        using (var saved = await SaveAsync(other, Changes(other, 1, ("sets", new[] { Set(name: "Khác") }), ("words", new[] { Word("w1", vi: "khác") })))) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        Assert.Single((await LoadAsync(other)).GetProperty("words").EnumerateArray());
        Assert.Equal(2, (await LoadAsync(me)).GetProperty("words").GetArrayLength());
        await RefusedAsync(other, Changes(me, 2), HttpStatusCode.Forbidden, "ERR-STUDY-403-01");
    }

    [Fact]
    public async Task OtherLearnersSeeMeaningsAndExamplesButNotWhoSavedThem()
    {
        var term = "zz" + Guid.NewGuid().ToString("N")[..12];
        async Task<SignedInClient> LearnerAsync(params Dictionary<string, object?>[] words)
        {
            var learner = await SignedInClient.CreateWithAnyCodeAsync(factory);
            using var saved = await SaveAsync(learner, Changes(learner, 1, ("sets", new[] { Set() }), ("words", words)));
            Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
            return learner;
        }

        Dictionary<string, object?> Shared(string id, string en, string vi, string ex, string exVi, string note = "") =>
            new(Word(id, en: en, vi: vi)) { ["ex"] = ex, ["exVi"] = exVi, ["note"] = note };

        async Task<JsonElement> ReadAsync(SignedInClient learner, string word)
        {
            using var response = await learner.SendAsync(HttpMethod.Get, "/api/study/shared?term=" + Uri.EscapeDataString(word), null);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return await response.JsonAsync();
        }

        static string?[] Texts(JsonElement body, string name) => [.. body.GetProperty(name).EnumerateArray().Select(m => m.GetProperty("text").GetString())];

        using var first = await LearnerAsync(
            Shared("a", term, "nghĩa hiếm", "Call me at 0912 345 678.", "Gọi tôi."), Shared("b", term, "nghĩa hay dùng", "A good example.", "Một ví dụ hay.", "ghi chú riêng"));
        using var second = await LearnerAsync(
            Shared("a", term.ToUpperInvariant(), "Nghĩa hay dùng", "", ""), Shared("b", term, "hỏi ai@example.com", "", ""), Shared("c", term + "s", "từ khác", "", ""));
        using var me = await LearnerAsync(Shared("a", term, "nghĩa của tôi", "", ""));

        var shared = await ReadAsync(me, $"  {term} ");
        var meanings = Texts(shared, "meanings");
        Assert.Equal("nghĩa hay dùng", meanings[0], ignoreCase: true);
        Assert.Equal("nghĩa hiếm", Assert.Single(meanings[1..]));
        Assert.Equal("verb", shared.GetProperty("meanings")[0].GetProperty("pos").GetString());
        var example = Assert.Single(shared.GetProperty("examples").EnumerateArray());
        Assert.Equal("A good example.", example.GetProperty("text").GetString());
        Assert.Equal("Một ví dụ hay.", example.GetProperty("translation").GetString());
        var raw = shared.GetRawText();
        Assert.DoesNotContain("ghi chú riêng", raw, StringComparison.Ordinal);
        Assert.DoesNotContain(first.UserId.ToString(), raw, StringComparison.OrdinalIgnoreCase);

        Assert.Empty(Texts(await ReadAsync(me, " "), "meanings"));
        Assert.Empty(Texts(await ReadAsync(me, ".*"), "meanings"));

        // Nothing of a blocked account is offered.
        await factory.Services.GetRequiredService<MongoStorage>().Database.GetCollection<BsonDocument>("users").UpdateOneAsync(
            new BsonDocument("_id", new BsonBinaryData(first.UserId, GuidRepresentation.Standard)),
            new BsonDocument("$set", new BsonDocument("BlockedAt", DateTime.UtcNow)), cancellationToken: TestContext.Current.CancellationToken);
        shared = await ReadAsync(me, term);
        Assert.Equal("Nghĩa hay dùng", Assert.Single(Texts(shared, "meanings")));
        Assert.Empty(Texts(shared, "examples"));
    }

    private static Dictionary<string, object?> Grammar(string id, params string[] words) => new()
    {
        ["id"] = id, ["words"] = words, ["lv"] = 1, ["due"] = 1_700_000_000_000, ["ok"] = 1, ["bad"] = 0, ["last"] = 1_700_000_000_000,
    };

    private static Dictionary<string, object?> Mistake(string id, string said = "has") => new()
    {
        ["id"] = id, ["kind"] = "gap", ["word"] = "", ["gram"] = "g1", ["en"] = "Present perfect", ["vi"] = "", ["formula"] = "have + V3", ["ex"] = "I have lost it.",
        ["exVi"] = "Tôi mất nó rồi.", ["gap"] = "I _____ lost it.", ["ans"] = "have", ["said"] = said, ["n"] = 1, ["last"] = 1_700_000_000_000, ["done"] = 0,
    };

    [Fact]
    public async Task GrammarProgressAndMistakesAreKeptPerAccountAndRemoved()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        using (var created = await me.SendAsync(HttpMethod.Post, "/api/library/items", new
        {
            kind = "grammar", term = "Present perfect", formula = "have + V3", note = "riêng", clientRequestId = Guid.NewGuid(),
            examples = new[] { new { text = "I have lost it.", translation = "Tôi mất nó rồi." } },
        })) Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        using var other = await SignedInClient.CreateWithAnyCodeAsync(factory);
        using (var list = await other.SendAsync(HttpMethod.Get, "/api/study/grammar", null)) Assert.Equal(0, (await list.JsonAsync()).GetArrayLength());
        using (var list = await me.SendAsync(HttpMethod.Get, "/api/study/grammar", null))
        {
            var item = Assert.Single((await list.JsonAsync()).EnumerateArray());
            Assert.Equal("have + V3", item.GetProperty("formula").GetString());
            Assert.Equal("Tôi mất nó rồi.", item.GetProperty("examples")[0].GetProperty("translation").GetString());
        }

        using (var saved = await SaveAsync(me, Changes(me, 1, ("grammar", new[] { Grammar("g1", "w1"), Grammar("g2") }), ("mistakes", new[] { Mistake("m1"), Mistake("m2") }))))
            Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        using (var saved = await SaveAsync(other, Changes(other, 1, ("mistakes", new[] { Mistake("m1", "khác") })))) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        using (var saved = await SaveAsync(me, Changes(me, 2, ("removedGrammar", SecondGrammar), ("removedMistakes", SecondMistake)))) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        var data = await LoadAsync(me);
        var grammar = Assert.Single(data.GetProperty("grammar").EnumerateArray());
        Assert.Equal("w1", grammar.GetProperty("words")[0].GetString());
        Assert.Equal(1, grammar.GetProperty("lv").GetInt32());
        Assert.Equal("has", Assert.Single(data.GetProperty("mistakes").EnumerateArray()).GetProperty("said").GetString());
        Assert.Empty((await LoadAsync(other)).GetProperty("grammar").EnumerateArray());

        foreach (var bad in new[]
        {
            Changes(me, 3, ("grammar", new[] { Grammar("g", [.. Enumerable.Range(0, 51).Select(i => $"w{i}")]) })),
            Changes(me, 3, ("grammar", new[] { new Dictionary<string, object?>(Grammar("g")) { ["lv"] = 6 } })),
            Changes(me, 3, ("mistakes", new[] { Mistake("m", new string('x', 401)) })),
            Changes(me, 3, ("mistakes", new[] { Mistake("m"), Mistake("m") })),
        }) await RefusedAsync(me, bad, HttpStatusCode.BadRequest, "ERR-STUDY-400-01");
        await RefusedAsync(me, Changes(me, 3, ("mistakes", Enumerable.Range(0, 1000).Select(i => Mistake($"n{i}")).ToArray())),
            HttpStatusCode.UnprocessableEntity, "ERR-STUDY-422-01");
    }

    [Fact]
    public async Task ARepeatedRequestCountsOnceAndAnOldVersionIsRefused()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        var body = Changes(me, 1, ("sets", new[] { Set() }));
        foreach (var _ in Enumerable.Range(0, 2))
        {
            using var saved = await SaveAsync(me, body);
            Assert.Equal(2, (await saved.JsonAsync()).GetProperty("version").GetInt64());
        }

        await RefusedAsync(me, Changes(me, 1, ("removedSets", FirstSet)), HttpStatusCode.Conflict, "ERR-STUDY-409-01");
        Assert.Single((await LoadAsync(me)).GetProperty("sets").EnumerateArray());

        using var unchanged = await me.SendAsync(HttpMethod.Get, "/api/study?since=2", null);
        Assert.Equal(HttpStatusCode.NoContent, unchanged.StatusCode);
        using var changed = await me.SendAsync(HttpMethod.Get, "/api/study?since=1", null);
        Assert.Equal(HttpStatusCode.OK, changed.StatusCode);
    }

    [Fact]
    public async Task OnlyOneOfTwoDevicesSavingAtTheSameTimeWins()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        var answers = await Task.WhenAll(Enumerable.Range(0, 4).Select(i => SaveAsync(me, Changes(me, 1, ("sets", new[] { Set($"s{i}") })))));
        Assert.Equal(1, answers.Count(a => a.StatusCode == HttpStatusCode.OK));
        Assert.Equal(3, answers.Count(a => a.StatusCode == HttpStatusCode.Conflict));
        foreach (var answer in answers) answer.Dispose();
        Assert.Single((await LoadAsync(me)).GetProperty("sets").EnumerateArray());
    }

    [Fact]
    public async Task DeletingASetDeletesItsWordsButKeepsAWordMovedElsewhere()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        using (await SaveAsync(me, Changes(me, 1, ("sets", new[] { Set(), Set("s2") }), ("words", new[] { Word("a"), Word("b"), Word("c", "s2") })))) { }
        using (var saved = await SaveAsync(me, Changes(me, 2, ("removedSets", FirstSet), ("removedWords", ThirdWord), ("words", new[] { Word("b", "s2") })))) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        var data = await LoadAsync(me);
        Assert.Equal("s2", Assert.Single(data.GetProperty("sets").EnumerateArray()).GetProperty("id").GetString());
        Assert.Equal("b", Assert.Single(data.GetProperty("words").EnumerateArray()).GetProperty("id").GetString());
    }

    [Fact]
    public async Task BadDataIsRefusedAndNothingOfItIsKept()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        (string, object?) sets = ("sets", new[] { Set() });
        var bad = new Dictionary<string, object?>[]
        {
            Changes(me, 1, sets, ("words", new[] { Word("w", set: "missing") })),
            Changes(me, 1, sets, ("words", new[] { Word("w/../x") })),
            Changes(me, 1, sets, ("words", new[] { Word("w", en: new string('a', 81)) })),
            Changes(me, 1, sets, ("words", new[] { Word("w", vi: " ") })),
            Changes(me, 1, sets, ("words", new[] { Word("w"), Word("w") })),
            Changes(me, 1, sets, ("words", new Dictionary<string, object?>?[] { null })),
            Changes(me, 1, sets, ("words", Enumerable.Range(0, 1001).Select(i => Word($"w{i}")).ToArray())),
            Changes(me, 1, ("sets", new[] { new Dictionary<string, object?>(Set()) { ["color"] = "red;}" } })),
            Changes(me, 1, sets, ("profile", new Dictionary<string, object?> { ["cfg"] = new Dictionary<string, object?> { ["$where"] = "1" } })),
            Changes(me, 1, sets, ("profile", new { name = new string('x', 300_000) })),
        };
        foreach (var body in bad) await RefusedAsync(me, body, HttpStatusCode.BadRequest, "ERR-STUDY-400-01");

        using (var noToken = await SaveAsync(me, Changes(me, 1, sets), withToken: false)) Assert.Equal(HttpStatusCode.BadRequest, noToken.StatusCode);
        var data = await LoadAsync(me);
        Assert.Equal(1, data.GetProperty("version").GetInt64());
        Assert.Equal(0, data.GetProperty("sets").GetArrayLength());
    }

    [Fact]
    public async Task AnAccountHoldsAtMostTenThousandWords()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        using (await SaveAsync(me, Changes(me, 1, ("sets", new[] { Set() })))) { }
        for (var part = 0; part < 10; part++)
        {
            using var saved = await SaveAsync(me, Changes(me, part + 2, ("words", Enumerable.Range(part * 1000, 1000).Select(i => Word($"w{i}")).ToArray())));
            Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        }

        await RefusedAsync(me, Changes(me, 12, ("words", new[] { Word("one-more") })), HttpStatusCode.UnprocessableEntity, "ERR-STUDY-422-01");
        // Changing a word that is already there still works at the limit.
        using var changed = await SaveAsync(me, Changes(me, 12, ("words", new[] { Word("w1", vi: "vay") })));
        Assert.Equal(HttpStatusCode.OK, changed.StatusCode);
    }

    [Fact]
    public async Task WordsOfTheEarlierLibraryAreCopiedOnceAndGrammarStaysInItsOwnPlace()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(factory);
        // Not CreateWithAnyCodeAsync: that one opens the new app, and the words must be there before the first visit.
        using (await me.SendAsync(HttpMethod.Post, "/api/auth/email-code/request", new { email })) { }
        using (await me.SendAsync(HttpMethod.Post, "/api/auth/email-code/verify", new { email, code = "123456" })) { }
        using (await me.SendAsync(HttpMethod.Get, "/api/auth/antiforgery", null, withToken: false)) { }
        var collection = Guid.NewGuid();
        using (await me.SendAsync(HttpMethod.Post, "/api/library/collections", new { id = collection, name = "Du lịch" })) { }
        foreach (var meaning in new[] { "vé", "tấm vé", "vé" })
        {
            var word = new Dictionary<string, object?>(LibraryTestExtensions.Word("Ticket", meaning))
            {
                ["collectionId"] = collection, ["partOfSpeech"] = "Danh từ", ["ipa"] = "/ˈtɪkɪt/", ["note"] = "đi tàu",
                ["examples"] = new[] { new { text = "Buy a ticket.", translation = "Mua vé." }, new { text = "Two tickets.", translation = "" } },
            };
            using var created = await me.PostItemAsync(word);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        }
        using (var grammar = await me.PostItemAsync(LibraryTestExtensions.Grammar())) Assert.Equal(HttpStatusCode.Created, grammar.StatusCode);

        var data = await LoadAsync(me);
        var set = Assert.Single(data.GetProperty("sets").EnumerateArray());
        Assert.Equal("Du lịch", set.GetProperty("name").GetString());
        var copy = Assert.Single(data.GetProperty("words").EnumerateArray());
        Assert.Equal(set.GetProperty("id").GetString(), copy.GetProperty("set").GetString());
        Assert.Equal(("Ticket", "noun", "/ˈtɪkɪt/", "Buy a ticket.", "Mua vé.", "đi tàu Ví dụ khác: Two tickets."),
            (copy.GetProperty("en").GetString(), copy.GetProperty("pos").GetString(), copy.GetProperty("ipa").GetString(),
                copy.GetProperty("ex").GetString(), copy.GetProperty("exVi").GetString(), copy.GetProperty("note").GetString()));
        Assert.Equal("vé; tấm vé", copy.GetProperty("vi").GetString());

        // The copy can be saved again as it is, deleted for good, and the originals are untouched.
        var account = data.GetProperty("account").GetGuid();
        using (var saved = await SaveAsync(me, new { requestId = Guid.NewGuid(), account, baseVersion = 1, words = new[] { copy } })) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        using (var saved = await SaveAsync(me, new { requestId = Guid.NewGuid(), account, baseVersion = 2, removedSets = new[] { set.GetProperty("id").GetString() } })) Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        Assert.Equal(0, (await LoadAsync(me)).GetProperty("words").GetArrayLength());
        using var original = await me.SendAsync(HttpMethod.Get, "/api/library/items?kind=word", null);
        Assert.Equal(3, (await original.JsonAsync()).GetProperty("totalCount").GetInt32());
        using var grammarList = await me.SendAsync(HttpMethod.Get, "/api/library/items?kind=grammar", null);
        Assert.Equal(1, (await grammarList.JsonAsync()).GetProperty("totalCount").GetInt32());
    }

    [Fact]
    public async Task SigningOutEndsTheSessionAndAlsoWorksWithoutOne()
    {
        using var me = await SignedInClient.CreateWithAnyCodeAsync(factory);
        using (var first = await me.SendAsync(HttpMethod.Post, "/api/auth/logout", null)) Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        using (var load = await me.SendAsync(HttpMethod.Get, "/api/study", null)) Assert.Equal(HttpStatusCode.Unauthorized, load.StatusCode);
        using (await me.SendAsync(HttpMethod.Get, "/api/auth/antiforgery", null, withToken: false)) { }
        using var again = await me.SendAsync(HttpMethod.Post, "/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, again.StatusCode);
        using var noToken = await me.SendAsync(HttpMethod.Post, "/api/auth/logout", null, withToken: false);
        Assert.Equal(HttpStatusCode.BadRequest, noToken.StatusCode);
    }
}
