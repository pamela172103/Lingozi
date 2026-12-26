using System.Globalization;
using System.Net;
using System.Text.Json;
using Lingozi.Mongo;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Lingozi.Api.IntegrationTests;

/// <summary>The admin statistics (ADR 0010): who may read them, and what they count.</summary>
public sealed class AdminTests(MongoApiFactory factory) : IClassFixture<MongoApiFactory>
{
    private const string Password = "quan tri 2026";

    private WebApplicationFactory<Program> WithAdmin(string email) =>
        factory.WithWebHostBuilder(b => b.UseSetting("Auth:AdminEmails", $" other@example.com, {email.ToUpperInvariant()}"));

    private static async Task<SignedInClient> RegisterAsync(WebApplicationFactory<Program> app, string email, string path = "register")
    {
        var me = await SignedInClient.AnonymousAsync(app);
        using (var response = await me.SendAsync(HttpMethod.Post, "/api/auth/" + path, new { email, password = Password }))
            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        using var refreshed = await me.SendAsync(HttpMethod.Get, "/api/auth/antiforgery", null, withToken: false);
        return me;
    }

    private static async Task RefusedAsync(SignedInClient me, HttpStatusCode status)
    {
        foreach (var path in new[] { "overview", "learners" })
        {
            using var response = await me.SendAsync(HttpMethod.Get, "/api/admin/" + path, null);
            Assert.Equal(status, response.StatusCode);
        }
    }

    private static async Task<JsonElement> GetAsync(SignedInClient me, string path)
    {
        using var response = await me.SendAsync(HttpMethod.Get, "/api/admin/" + path, null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl!.NoStore);
        return await response.JsonAsync();
    }

    private static string Day(int ago) => DateTime.UtcNow.AddHours(7).AddDays(-ago).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static async Task StudyAsync(SignedInClient me, object profile, params int[] levels)
    {
        using var loaded = await me.SendAsync(HttpMethod.Get, "/api/study", null);
        var study = await loaded.JsonAsync();
        using var saved = await me.SendAsync(HttpMethod.Post, "/api/study/changes", new
        {
            requestId = Guid.NewGuid(),
            account = study.GetProperty("account").GetGuid(),
            baseVersion = study.GetProperty("version").GetInt64(),
            profile,
            sets = new[] { new { id = "s1", name = "Bộ riêng tư", created = 1 } },
            words = levels.Select((lv, i) => new { id = $"w{i}", set = "s1", en = $"secret{i}", vi = "bí mật", lv, due = 0, ok = 0, bad = 0, created = 1, last = 0 }),
        });
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
    }

    [Fact]
    public async Task OnlyListedAccountsWithAPasswordMayRead()
    {
        var email = TestExtensions.NewEmail();
        using var before = await RegisterAsync(factory, email);
        await RefusedAsync(before, HttpStatusCode.Forbidden); // nobody is listed by default

        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        Assert.True((await GetAsync(admin, "overview")).GetProperty("total").GetInt32() >= 1);

        using var learner = await RegisterAsync(app, TestExtensions.NewEmail());
        await RefusedAsync(learner, HttpStatusCode.Forbidden);
        using var visitor = await SignedInClient.AnonymousAsync(app);
        await RefusedAsync(visitor, HttpStatusCode.Unauthorized);
    }

    // In demo mode any code opens an account without a password, and registering proves nothing about the mailbox.
    [Fact]
    public async Task AListedEmailWithoutAPasswordCannotBeTaken()
    {
        var email = TestExtensions.NewEmail();
        using var app = WithAdmin(email);
        using var visitor = await SignedInClient.AnonymousAsync(app);
        using (var register = await visitor.SendAsync(HttpMethod.Post, "/api/auth/register", new { email, password = Password }))
            Assert.Equal("ERR-AUTH-409-04", await register.ProblemCodeAsync());

        using var byCode = await SignedInClient.CreateWithAnyCodeAsync(app, email);
        await RefusedAsync(byCode, HttpStatusCode.Forbidden);
        using (var set = await byCode.SendAsync(HttpMethod.Post, "/api/auth/password", new { newPassword = Password }))
            Assert.Equal("ERR-AUTH-409-04", await set.ProblemCodeAsync());
        await RefusedAsync(byCode, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task CountsStudyWithoutShowingWords()
    {
        var email = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        var before = await GetAsync(admin, "overview");

        var tag = Guid.NewGuid().ToString("N");
        using var busy = await RegisterAsync(app, $"busy-{tag}@example.com");
        await StudyAsync(busy, new
        {
            name = "Bình",
            days = new Dictionary<string, object?>
            {
                [Day(0)] = new { n = 10, ok = 7, s = 1, c = 5 },
                [Day(3)] = new { n = 0, ok = 0, s = 0, c = 0, add = 2 },
                [Day(40)] = new { n = 5, ok = 5, s = 1, c = 5 },
                [Day(1)] = new { n = 0, ok = 0, s = 0, c = 0, f = 1 }, // a frozen day is not study
                [Day(-9)] = new { n = 99, ok = 99, s = 1 }, // wrong clock
                ["not a day"] = new { n = 99 },
                [Day(2)] = "junk",
            },
        }, 0, 3, 5);
        using var idle = await RegisterAsync(app, $"idle-{tag}@example.com");

        var after = await GetAsync(admin, "overview");
        int Added(string name) => after.GetProperty(name).GetInt32() - before.GetProperty(name).GetInt32();
        Assert.Equal((2, 2, 1, 1, 1, 1), (Added("total"), Added("new7"), Added("activeToday"), Added("active7"), Added("active30"), Added("neverStudied")));
        var days = after.GetProperty("days");
        Assert.Equal(30, days.GetArrayLength());
        Assert.Equal(Day(0), days[29].GetProperty("date").GetString());
        Assert.True(days[29].GetProperty("newAccounts").GetInt32() >= 2);

        var page = await GetAsync(admin, "learners?search=" + tag.ToUpperInvariant());
        Assert.Equal(2, page.GetProperty("total").GetInt32());
        var row = page.GetProperty("items")[0]; // studied last comes first
        Assert.Equal("Bình", row.GetProperty("name").GetString());
        Assert.Equal(Day(0), row.GetProperty("lastStudied").GetString());
        Assert.Equal((2, 15, 12, 1, 3, 2), (Int("studyDays"), Int("answers"), Int("correct"), Int("sets"), Int("words"), Int("learned")));
        Assert.Equal(JsonValueKind.Null, page.GetProperty("items")[1].GetProperty("lastStudied").ValueKind);
        Assert.DoesNotContain("secret", page.GetRawText(), StringComparison.Ordinal);
        int Int(string name) => row.GetProperty(name).GetInt32();

        var byEmail = await GetAsync(admin, $"learners?search={tag}&sort=email&page=99");
        Assert.Equal(1, byEmail.GetProperty("page").GetInt32());
        Assert.StartsWith("busy", byEmail.GetProperty("items")[0].GetProperty("email").GetString(), StringComparison.Ordinal);
    }

    private static async Task<Guid> IdAsync(SignedInClient admin, string email) =>
        (await GetAsync(admin, "learners?search=" + email)).GetProperty("items")[0].GetProperty("id").GetGuid();

    private static async Task ChangeAsync(SignedInClient me, HttpMethod method, string path, HttpStatusCode status, string? code = null)
    {
        using var response = await me.SendAsync(method, "/api/admin/learners/" + path, null);
        Assert.Equal(status, response.StatusCode);
        if (code is not null) Assert.Equal(code, await response.ProblemCodeAsync());
    }

    private static async Task<HttpStatusCode> SessionAsync(SignedInClient me)
    {
        using var response = await me.SendAsync(HttpMethod.Get, "/api/auth/me", null);
        return response.StatusCode;
    }

    [Fact]
    public async Task ABlockedAccountIsSignedOutUntilUnblocked()
    {
        string email = TestExtensions.NewEmail(), other = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        using var learner = await RegisterAsync(app, other);
        await StudyAsync(learner, new { name = "Chi" }, 1);
        var id = await IdAsync(admin, other);

        await ChangeAsync(admin, HttpMethod.Post, $"{id}/block", HttpStatusCode.NoContent);
        Assert.Equal(HttpStatusCode.Unauthorized, await SessionAsync(learner));
        Assert.True((await GetAsync(admin, "learners?search=" + other)).GetProperty("items")[0].GetProperty("isBlocked").GetBoolean());
        using var visitor = await SignedInClient.AnonymousAsync(app);
        using (var right = await visitor.SendAsync(HttpMethod.Post, "/api/auth/login", new { email = other, password = Password }))
            Assert.Equal("ERR-AUTH-403-04", await right.ProblemCodeAsync());
        using (var wrong = await visitor.SendAsync(HttpMethod.Post, "/api/auth/login", new { email = other, password = "not this one" }))
            Assert.Equal("ERR-AUTH-401-03", await wrong.ProblemCodeAsync());

        await ChangeAsync(admin, HttpMethod.Post, $"{id}/unblock", HttpStatusCode.NoContent);
        using var back = await RegisterAsync(app, other, "login");
        using var study = await back.SendAsync(HttpMethod.Get, "/api/study", null);
        Assert.Equal(1, (await study.JsonAsync()).GetProperty("words").GetArrayLength());
    }

    // Accounts stored before blocking existed have no BlockedAt field at all.
    [Fact]
    public async Task AnOlderAccountIsNotShownAsBlocked()
    {
        string email = TestExtensions.NewEmail(), older = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        using var learner = await RegisterAsync(app, older);
        await app.Services.GetRequiredService<MongoStorage>().Database.GetCollection<BsonDocument>("users").UpdateOneAsync(
            new BsonDocument("NormalizedEmail", older), new BsonDocument("$unset", new BsonDocument("BlockedAt", "")), cancellationToken: TestContext.Current.CancellationToken);

        Assert.False(await IsShownBlockedAsync());
        Assert.Equal(HttpStatusCode.OK, await SessionAsync(learner));

        var id = await IdAsync(admin, older);
        await ChangeAsync(admin, HttpMethod.Post, $"{id}/block", HttpStatusCode.NoContent);
        Assert.True(await IsShownBlockedAsync());
        Assert.Equal(HttpStatusCode.Unauthorized, await SessionAsync(learner));
        await ChangeAsync(admin, HttpMethod.Post, $"{id}/unblock", HttpStatusCode.NoContent);
        Assert.False(await IsShownBlockedAsync());

        async Task<bool> IsShownBlockedAsync() =>
            (await GetAsync(admin, "learners?search=" + older)).GetProperty("items")[0].GetProperty("isBlocked").GetBoolean();
    }

    // Demo mode accepts any code for an account without a password; a block has to hold there too.
    [Fact]
    public async Task ABlockedAccountWithoutAPasswordCannotBeOpenedOrTaken()
    {
        string email = TestExtensions.NewEmail(), other = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        using var learner = await SignedInClient.CreateWithAnyCodeAsync(app, other);
        await ChangeAsync(admin, HttpMethod.Post, $"{learner.UserId}/block", HttpStatusCode.NoContent);

        Assert.Equal(HttpStatusCode.Unauthorized, await SessionAsync(learner));
        using var visitor = await SignedInClient.AnonymousAsync(app);
        using (var code = await visitor.SendAsync(HttpMethod.Post, "/api/auth/email-code/verify", new { email = other, code = "123456" }))
            Assert.Equal("ERR-AUTH-403-04", await code.ProblemCodeAsync());
        using var register = await visitor.SendAsync(HttpMethod.Post, "/api/auth/register", new { email = other, password = Password });
        Assert.Equal("ERR-AUTH-403-04", await register.ProblemCodeAsync());
    }

    [Fact]
    public async Task DeletingAnAccountRemovesAllItsDataAndNothingElse()
    {
        string email = TestExtensions.NewEmail(), gone = TestExtensions.NewEmail(), kept = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        using var learner = await RegisterAsync(app, gone);
        using var neighbour = await RegisterAsync(app, kept);
        await StudyAsync(learner, new { name = "Dũng" }, 1, 2);
        await StudyAsync(neighbour, new { name = "Giang" }, 1, 2);
        Guid id = await IdAsync(admin, gone), keptId = await IdAsync(admin, kept);
        var db = app.Services.GetRequiredService<MongoStorage>().Database;
        foreach (var name in new[] { "knowledgeItems", "wordCollections", "practiceSessions" })
        {
            foreach (var owner in new[] { id, keptId })
            {
                await db.GetCollection<BsonDocument>(name).InsertOneAsync(
                    new BsonDocument { ["_id"] = Uuid(Guid.NewGuid()), ["UserId"] = Uuid(owner) }, cancellationToken: TestContext.Current.CancellationToken);
            }
        }
        foreach (var address in new[] { gone, kept })
        {
            await db.GetCollection<BsonDocument>("emailLoginCodes").InsertOneAsync(new BsonDocument("Email", address), cancellationToken: TestContext.Current.CancellationToken);
            await db.GetCollection<BsonDocument>("emailOutbox").InsertOneAsync(new BsonDocument { ["ToAddress"] = address, ["Status"] = 1 }, cancellationToken: TestContext.Current.CancellationToken);
        }

        var keptBefore = await TracesAsync(db, keptId, kept);
        Assert.Equal(10, (await TracesAsync(db, id, gone)).Count); // every collection that may hold data of an account
        await ChangeAsync(admin, HttpMethod.Delete, $"{id}", HttpStatusCode.NoContent);
        Assert.Empty(await TracesAsync(db, id, gone));
        Assert.Equal(keptBefore, await TracesAsync(db, keptId, kept));
        await ChangeAsync(admin, HttpMethod.Delete, $"{id}", HttpStatusCode.NoContent); // a repeated request is fine
        await ChangeAsync(admin, HttpMethod.Post, $"{id}/block", HttpStatusCode.NotFound, "ERR-ADMIN-404-01");

        Assert.Equal(HttpStatusCode.Unauthorized, await SessionAsync(learner));
        Assert.Equal(HttpStatusCode.OK, await SessionAsync(neighbour));
        using var again = await RegisterAsync(app, gone); // the email is free again and starts empty
        using var study = await again.SendAsync(HttpMethod.Get, "/api/study", null);
        Assert.Equal(0, (await study.JsonAsync()).GetProperty("words").GetArrayLength());
    }

    [Fact]
    public async Task OnlyAdminsMayChangeAccountsAndNeverAnAdminAccount()
    {
        var email = TestExtensions.NewEmail();
        using (await RegisterAsync(factory, email)) { }
        using var app = WithAdmin(email);
        using var admin = await RegisterAsync(app, email, "login");
        using var learner = await RegisterAsync(app, TestExtensions.NewEmail());
        using var visitor = await SignedInClient.AnonymousAsync(app);
        var id = await IdAsync(admin, email);
        foreach (var (method, path) in new[] { (HttpMethod.Post, $"{id}/block"), (HttpMethod.Post, $"{id}/unblock"), (HttpMethod.Delete, $"{id}") })
        {
            await ChangeAsync(visitor, method, path, HttpStatusCode.Unauthorized);
            await ChangeAsync(learner, method, path, HttpStatusCode.Forbidden, "ERR-ADMIN-403-01");
            await ChangeAsync(admin, method, path, HttpStatusCode.Conflict, "ERR-ADMIN-409-01");
            using var forged = await admin.SendAsync(method, "/api/admin/learners/" + path, null, withToken: false);
            Assert.Equal("ERR-AUTH-400-05", await forged.ProblemCodeAsync());
        }

        Assert.Equal(HttpStatusCode.OK, await SessionAsync(admin));
    }

    private static BsonBinaryData Uuid(Guid id) => new(id, GuidRepresentation.Standard);

    /// <summary>The collections with a document that names the account, with the number of documents.</summary>
    private static async Task<SortedDictionary<string, int>> TracesAsync(IMongoDatabase db, Guid id, string email)
    {
        var found = new SortedDictionary<string, int>(StringComparer.Ordinal);
        foreach (var name in await (await db.ListCollectionNamesAsync(cancellationToken: TestContext.Current.CancellationToken)).ToListAsync(TestContext.Current.CancellationToken))
        {
            var documents = await db.GetCollection<BsonDocument>(name).Find(new BsonDocument()).ToListAsync(TestContext.Current.CancellationToken);
            // A write guard may keep the random id of the account, never its email.
            var count = documents.Count(d => d.ToString().Contains(email, StringComparison.Ordinal)
                || (name != "writeGuards" && d.Values.Any(v => v.IsBsonBinaryData && v.AsBsonBinaryData == Uuid(id))));
            if (count > 0) found[name] = count;
        }

        return found;
    }
}
