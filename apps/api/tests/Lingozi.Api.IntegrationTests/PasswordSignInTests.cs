using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace Lingozi.Api.IntegrationTests;

/// <summary>Email and password accounts (ADR 0004, amended 2026-12-26) on the database the site uses.</summary>
public sealed class PasswordSignInTests(MongoApiFactory factory) : IClassFixture<MongoApiFactory>
{
    private const string Password = "mèo con 2026";
    private const string Other = "another-secret-7";

    private WebApplicationFactory<Program> WithoutDemo() => factory.WithWebHostBuilder(b => b.UseSetting("Auth:AllowAnyCodeForDemo", "false"));

    private static Task<HttpResponseMessage> PostAsync(SignedInClient me, string path, object body) => me.SendAsync(HttpMethod.Post, "/api/auth/" + path, body);

    private static async Task DoneAsync(SignedInClient me, string path, object body)
    {
        using (var response = await PostAsync(me, path, body)) Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        using var refreshed = await me.SendAsync(HttpMethod.Get, "/api/auth/antiforgery", null, withToken: false);
    }

    private static async Task RefusedAsync(SignedInClient me, string path, object body, HttpStatusCode status, string code)
    {
        using var response = await PostAsync(me, path, body);
        Assert.Equal(status, response.StatusCode);
        Assert.Equal(code, await response.ProblemCodeAsync());
    }

    private static async Task<HttpStatusCode> StudyStatusAsync(SignedInClient me)
    {
        using var response = await me.SendAsync(HttpMethod.Get, "/api/study", null);
        return response.StatusCode;
    }

    private static async Task<JsonElement> StudyAsync(SignedInClient me)
    {
        using var response = await me.SendAsync(HttpMethod.Get, "/api/study", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.JsonAsync();
    }

    private static async Task SaveSetAsync(SignedInClient me, string name)
    {
        var study = await StudyAsync(me);
        using var saved = await me.SendAsync(HttpMethod.Post, "/api/study/changes", new
        {
            requestId = Guid.NewGuid(),
            account = study.GetProperty("account").GetGuid(),
            baseVersion = study.GetProperty("version").GetInt64(),
            sets = new[] { new { id = "s1", name, folder = "", color = "#f6b52e", created = 1 } },
        });
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
    }

    [Fact]
    public async Task RegisteredPersonSignsInElsewhereAndFindsOnlyTheirOwnData()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(me, "register", new { email = "  " + email.ToUpperInvariant(), password = Password });
        await SaveSetAsync(me, "Bộ của tôi");

        using var elsewhere = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(elsewhere, "login", new { email, password = Password });
        Assert.Equal("Bộ của tôi", (await StudyAsync(elsewhere)).GetProperty("sets")[0].GetProperty("name").GetString());

        using var stranger = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(stranger, "register", new { email = TestExtensions.NewEmail(), password = Password });
        Assert.Equal(0, (await StudyAsync(stranger)).GetProperty("sets").GetArrayLength());

        using var profile = await me.SendAsync(HttpMethod.Get, "/api/auth/me", null);
        var body = await profile.JsonAsync();
        Assert.Equal(email, body.GetProperty("email").GetString());
        Assert.True(body.GetProperty("hasPassword").GetBoolean());
    }

    [Fact]
    public async Task EmailWithAPasswordCannotBeRegisteredAgainNorOpenedWithAnyCode()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(me, "register", new { email, password = Password });

        using var intruder = await SignedInClient.AnonymousAsync(factory);
        await RefusedAsync(intruder, "register", new { email, password = Other }, HttpStatusCode.Conflict, "ERR-AUTH-409-03");
        await RefusedAsync(intruder, "email-code/verify", new { email, code = "123456" }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-01");
        Assert.Equal(HttpStatusCode.Unauthorized, await StudyStatusAsync(intruder));
    }

    [Fact]
    public async Task UnknownEmailAndWrongPasswordGetTheSameAnswer()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(me, "register", new { email, password = Password });

        using var visitor = await SignedInClient.AnonymousAsync(factory);
        await RefusedAsync(visitor, "login", new { email, password = Other }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
        await RefusedAsync(visitor, "login", new { email = TestExtensions.NewEmail(), password = Other }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
        await RefusedAsync(visitor, "login", new { email }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
    }

    [Fact]
    public async Task FiveWrongPasswordsLockTheAccountForFifteenMinutes()
    {
        var clock = new MutableTimeProvider(DateTimeOffset.UtcNow);
        using var timed = factory.WithWebHostBuilder(b => b.ConfigureServices(s => s.AddSingleton<TimeProvider>(clock)));
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(timed);
        await DoneAsync(me, "register", new { email, password = Password });

        using var visitor = await SignedInClient.AnonymousAsync(timed);
        for (var i = 0; i < 4; i++) await RefusedAsync(visitor, "login", new { email, password = Other }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
        await RefusedAsync(visitor, "login", new { email, password = Other }, HttpStatusCode.Forbidden, "ERR-AUTH-403-03");
        using (var locked = await PostAsync(visitor, "login", new { email, password = Password }))
        {
            Assert.Equal(HttpStatusCode.Forbidden, locked.StatusCode);
            Assert.Equal(TimeSpan.FromMinutes(15), locked.Headers.RetryAfter!.Delta);
        }

        clock.Advance(TimeSpan.FromMinutes(15) + TimeSpan.FromSeconds(1));
        await DoneAsync(visitor, "login", new { email, password = Password });
        Assert.Equal(HttpStatusCode.OK, await StudyStatusAsync(visitor));
    }

    [Theory]
    [InlineData("short12")]
    [InlineData("aaaaaaaaaa")]
    [InlineData("12345678")]
    [InlineData("          ")]
    [InlineData(null)]
    public async Task WeakPasswordsAreRefused(string? password)
    {
        using var me = await SignedInClient.AnonymousAsync(factory);
        await RefusedAsync(me, "register", new { email = TestExtensions.NewEmail(), password }, HttpStatusCode.BadRequest, "ERR-AUTH-400-06");
    }

    [Fact]
    public async Task InvalidEmailAndMissingTokenAreRefused()
    {
        using var me = await SignedInClient.AnonymousAsync(factory);
        await RefusedAsync(me, "register", new { email = "an@", password = Password }, HttpStatusCode.BadRequest, "ERR-AUTH-400-01");
        using var response = await me.SendAsync(HttpMethod.Post, "/api/auth/login", new { email = TestExtensions.NewEmail(), password = Password }, withToken: false);
        Assert.Equal("ERR-AUTH-400-05", await response.ProblemCodeAsync());
    }

    // Accounts from before passwords: in demo mode anyone could open them, so registering keeps the data and closes them.
    [Fact]
    public async Task RegisteringAnEarlierDemoAccountKeepsItsDataAndEndsOtherSessions()
    {
        var email = TestExtensions.NewEmail();
        using var before = await SignedInClient.CreateWithAnyCodeAsync(factory, email);
        await SaveSetAsync(before, "Từ trước");

        using var owner = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(owner, "register", new { email, password = Password });

        Assert.Equal("Từ trước", (await StudyAsync(owner)).GetProperty("sets")[0].GetProperty("name").GetString());
        Assert.Equal(HttpStatusCode.Unauthorized, await StudyStatusAsync(before));
    }

    [Fact]
    public async Task OutsideDemoModeAnAccountWithoutPasswordCannotBeTakenByRegistering()
    {
        var email = TestExtensions.NewEmail();
        using var before = await SignedInClient.CreateWithAnyCodeAsync(factory, email);
        using var real = WithoutDemo();
        using var intruder = await SignedInClient.AnonymousAsync(real);
        await RefusedAsync(intruder, "register", new { email, password = Other }, HttpStatusCode.Conflict, "ERR-AUTH-409-04");
        Assert.Equal(HttpStatusCode.OK, await StudyStatusAsync(before));
    }

    [Fact]
    public async Task ChangingThePasswordNeedsTheCurrentOneAndSignsOutOtherDevices()
    {
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(me, "register", new { email, password = Password });
        using var phone = await SignedInClient.AnonymousAsync(factory);
        await DoneAsync(phone, "login", new { email, password = Password });

        await RefusedAsync(me, "password", new { currentPassword = Other, newPassword = Other }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
        await RefusedAsync(me, "password", new { currentPassword = Password, newPassword = "short" }, HttpStatusCode.BadRequest, "ERR-AUTH-400-06");
        await DoneAsync(me, "password", new { currentPassword = Password, newPassword = Other });

        Assert.Equal(HttpStatusCode.OK, await StudyStatusAsync(me));
        Assert.Equal(HttpStatusCode.Unauthorized, await StudyStatusAsync(phone));
        using var visitor = await SignedInClient.AnonymousAsync(factory);
        await RefusedAsync(visitor, "login", new { email, password = Password }, HttpStatusCode.Unauthorized, "ERR-AUTH-401-03");
        await DoneAsync(visitor, "login", new { email, password = Other });

        using var stranger = await SignedInClient.AnonymousAsync(factory);
        using var refused = await PostAsync(stranger, "password", new { currentPassword = Other, newPassword = Password });
        Assert.Equal(HttpStatusCode.Unauthorized, refused.StatusCode);
    }

    [Fact]
    public async Task ForgottenPasswordIsNotPromisedAMailThatCannotBeSent()
    {
        using var me = await SignedInClient.AnonymousAsync(factory);
        var email = TestExtensions.NewEmail();
        await RefusedAsync(me, "password/forgot", new { email }, HttpStatusCode.ServiceUnavailable, "ERR-AUTH-503-01");
        await RefusedAsync(me, "password/reset", new { email, code = "123456", password = Password }, HttpStatusCode.ServiceUnavailable, "ERR-AUTH-503-01");

        using var real = WithoutDemo(); // no Email:SmtpHost either
        using var visitor = await SignedInClient.AnonymousAsync(real);
        await RefusedAsync(visitor, "password/forgot", new { email }, HttpStatusCode.ServiceUnavailable, "ERR-AUTH-503-01");
    }
}

/// <summary>Resetting a password with the emailed code, on SQL Server (which can read the queued code).</summary>
[Collection(SqlServerApiFactory.CollectionName)]
public sealed class PasswordResetTests(SqlServerApiFactory factory)
{
    [Fact]
    public async Task EmailedCodeSetsANewPasswordAndEndsOtherSessions()
    {
        // A host that does not answer: the mail stays in the queue, where the test reads the code.
        using var app = factory.WithWebHostBuilder(b => b.UseSetting("Email:SmtpHost", "127.0.0.1").UseSetting("Email:SmtpPort", "1").UseSetting("Email:PollIntervalSeconds", "3600"));
        var email = TestExtensions.NewEmail();
        using var phone = await SignedInClient.AnonymousAsync(app);
        using (var registered = await phone.SendAsync(HttpMethod.Post, "/api/auth/register", new { email, password = "first-secret" }))
            Assert.Equal(HttpStatusCode.NoContent, registered.StatusCode);

        using var me = await SignedInClient.AnonymousAsync(app);
        using (var asked = await me.SendAsync(HttpMethod.Post, "/api/auth/password/forgot", new { email }))
            Assert.Equal(HttpStatusCode.NoContent, asked.StatusCode);
        var code = await app.LatestCodeAsync(email);
        using (var wrong = await me.SendAsync(HttpMethod.Post, "/api/auth/password/reset", new { email, code = TestExtensions.OtherCodeThan(code), password = "second-secret" }))
            Assert.Equal("ERR-AUTH-401-01", await wrong.ProblemCodeAsync());
        using (var weak = await me.SendAsync(HttpMethod.Post, "/api/auth/password/reset", new { email, code, password = "short" }))
            Assert.Equal("ERR-AUTH-400-06", await weak.ProblemCodeAsync());
        using (var done = await me.SendAsync(HttpMethod.Post, "/api/auth/password/reset", new { email, code, password = "second-secret" }))
            Assert.Equal(HttpStatusCode.NoContent, done.StatusCode);

        using (var session = await me.SendAsync(HttpMethod.Get, "/api/auth/me", null)) Assert.Equal(HttpStatusCode.OK, session.StatusCode);
        using (var ended = await phone.SendAsync(HttpMethod.Get, "/api/auth/me", null)) Assert.Equal(HttpStatusCode.Unauthorized, ended.StatusCode);
        using var visitor = await SignedInClient.AnonymousAsync(app);
        using (var old = await visitor.SendAsync(HttpMethod.Post, "/api/auth/login", new { email, password = "first-secret" }))
            Assert.Equal("ERR-AUTH-401-03", await old.ProblemCodeAsync());
        using var signedIn = await visitor.SendAsync(HttpMethod.Post, "/api/auth/login", new { email, password = "second-secret" });
        Assert.Equal(HttpStatusCode.NoContent, signedIn.StatusCode);
        await app.WithDbAsync(async db => Assert.True((await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions
            .SingleAsync(db.Users, u => u.NormalizedEmail == email, TestContext.Current.CancellationToken)).EmailConfirmed));
    }

    [Fact]
    public async Task ABlockedAccountCannotBeOpenedWithAnEmailedCode()
    {
        using var app = factory.WithWebHostBuilder(b => b.UseSetting("Email:SmtpHost", "127.0.0.1").UseSetting("Email:SmtpPort", "1").UseSetting("Email:PollIntervalSeconds", "3600"));
        var email = TestExtensions.NewEmail();
        using var me = await SignedInClient.AnonymousAsync(app);
        using (var registered = await me.SendAsync(HttpMethod.Post, "/api/auth/register", new { email, password = "first-secret" }))
            Assert.Equal(HttpStatusCode.NoContent, registered.StatusCode);
        string? before = null;
        await app.WithDbAsync(async db =>
        {
            var user = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.SingleAsync(db.Users, u => u.NormalizedEmail == email, TestContext.Current.CancellationToken);
            before = user.PasswordHash;
            user.BlockedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(TestContext.Current.CancellationToken);
        });

        using var visitor = await SignedInClient.AnonymousAsync(app);
        using (var asked = await visitor.SendAsync(HttpMethod.Post, "/api/auth/password/forgot", new { email }))
            Assert.Equal(HttpStatusCode.NoContent, asked.StatusCode);
        var code = await app.LatestCodeAsync(email);
        using (var reset = await visitor.SendAsync(HttpMethod.Post, "/api/auth/password/reset", new { email, code, password = "second-secret" }))
            Assert.Equal("ERR-AUTH-403-04", await reset.ProblemCodeAsync());
        using (var session = await visitor.SendAsync(HttpMethod.Get, "/api/auth/me", null)) Assert.Equal(HttpStatusCode.Unauthorized, session.StatusCode);
        await app.WithDbAsync(async db => Assert.Equal(before, (await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions
            .SingleAsync(db.Users, u => u.NormalizedEmail == email, TestContext.Current.CancellationToken)).PasswordHash));
    }
}
