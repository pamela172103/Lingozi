using System.Globalization;
using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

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
}
