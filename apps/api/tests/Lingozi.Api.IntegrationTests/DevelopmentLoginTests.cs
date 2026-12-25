using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace Lingozi.Api.IntegrationTests;

[Collection(SqlServerApiFactory.CollectionName)]
public sealed class DevelopmentLoginTests(SqlServerApiFactory factory)
{
    private WebApplicationFactory<Program> Development() => factory.WithWebHostBuilder(builder =>
        builder.UseEnvironment("Development").UseSetting("Auth:AllowAnyDevelopmentCode", "true"));

    [Theory]
    [InlineData("000000")]
    [InlineData("123456")]
    [InlineData("987654")]
    public async Task AnySixDigitsCreateSessionWithoutEmail(string code)
    {
        using var app = Development();
        using var client = new AuthClient(app);
        var email = TestExtensions.NewEmail();
        using var request = await client.RequestCodeAsync(email);
        Assert.Equal(HttpStatusCode.Accepted, request.StatusCode);
        Assert.Contains("development-code", await request.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        using var response = await client.VerifyCodeAsync(email, code);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith("__Host-lingozi.session=", StringComparison.Ordinal));
        using var second = await client.VerifyCodeAsync(email, "222222");
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        await app.WithDbAsync(async db =>
        {
            var user = await db.Users.SingleAsync(u => u.NormalizedEmail == email, TestContext.Current.CancellationToken);
            Assert.False(user.EmailConfirmed);
            Assert.False(await db.EmailLoginCodes.AnyAsync(c => c.Email == email, TestContext.Current.CancellationToken));
            Assert.False(await db.EmailOutbox.AnyAsync(m => m.ToAddress == email, TestContext.Current.CancellationToken));
        });
    }

    [Theory]
    [InlineData(null)]
    [InlineData("12345")]
    [InlineData("1234567")]
    [InlineData("12a456")]
    [InlineData("１２３４５６")]
    public async Task RejectsAnythingExceptSixAsciiDigits(string? code)
    {
        using var app = Development();
        using var client = new AuthClient(app);
        using var response = await client.VerifyCodeAsync(TestExtensions.NewEmail(), code);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Staging")]
    public void RefusesToStartWithBypassOutsideDevelopment(string environment)
    {
        using var app = factory.WithWebHostBuilder(builder => builder.UseEnvironment(environment)
            .UseSetting("Auth:AllowAnyDevelopmentCode", "true"));
        var exception = Assert.ThrowsAny<Exception>(() => app.CreateClient());
        Assert.Contains("only allowed in Development", exception.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task DemoSwitchAcceptsAnySixDigitsInProduction()
    {
        using var app = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Production")
            .UseSetting("Auth:AllowAnyDevelopmentCode", "false").UseSetting("Auth:AllowAnyCodeForDemo", "true"));
        using var client = new AuthClient(app, https: true);
        var email = TestExtensions.NewEmail();
        using var request = await client.RequestCodeAsync(email);
        Assert.Equal(HttpStatusCode.Accepted, request.StatusCode);
        Assert.Contains("development-code", await request.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        using var invalid = await client.VerifyCodeAsync(email, "12345");
        Assert.Equal(HttpStatusCode.Unauthorized, invalid.StatusCode);
        using var response = await client.VerifyCodeAsync(email, "123456");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        await app.WithDbAsync(async db =>
        {
            Assert.False((await db.Users.SingleAsync(u => u.NormalizedEmail == email, TestContext.Current.CancellationToken)).EmailConfirmed);
            Assert.False(await db.EmailOutbox.AnyAsync(m => m.ToAddress == email, TestContext.Current.CancellationToken));
        });
    }

    [Fact]
    public async Task NormalModeStillRequiresActualEmailCode()
    {
        using var client = new AuthClient(factory);
        var email = TestExtensions.NewEmail();
        using (await client.RequestCodeAsync(email)) { }
        var code = await factory.LatestCodeAsync(email);
        using var wrong = await client.VerifyCodeAsync(email, TestExtensions.OtherCodeThan(code));
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        using var correct = await client.VerifyCodeAsync(email, code);
        Assert.Equal(HttpStatusCode.OK, correct.StatusCode);
    }
}
