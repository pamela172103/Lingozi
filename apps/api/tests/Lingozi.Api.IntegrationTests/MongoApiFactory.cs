using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.MongoDb;

namespace Lingozi.Api.IntegrationTests;

/// <summary>Runs the real API against a real MongoDB replica set, as on Atlas (ADR 0008).</summary>
public sealed class MongoApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly MongoDbContainer _mongo = new MongoDbBuilder("mongo:8").WithReplicaSet("rs0").Build();

    public async ValueTask InitializeAsync() => await _mongo.StartAsync();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Database:Provider", "MongoDb");
        builder.UseSetting("Database:MongoName", "Lingozi");
        builder.UseSetting("ConnectionStrings:MongoDb", _mongo.GetConnectionString());
        builder.UseSetting("Auth:LoginCodeHmacKey", Convert.ToBase64String(new byte[32].Select((_, i) => (byte)(i + 1)).ToArray()));
        // Any 6 digits sign in, so these tests need no mailbox.
        builder.UseSetting("Auth:AllowAnyCodeForDemo", "true");
        builder.UseSetting("Auth:RequestCodePerIpPer10Minutes", "1000");
        builder.UseSetting("Auth:VerifyCodePerIpPer10Minutes", "1000");
        builder.UseSetting("Auth:PasswordPerIpPer10Minutes", "1000");
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _mongo.DisposeAsync();
    }
}
