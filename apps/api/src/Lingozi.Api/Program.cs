using Lingozi.Accounts;
using Lingozi.Accounts.Persistence;
using Lingozi.Api.Authentication;
using Lingozi.Api.Endpoints;
using Lingozi.Library;
using Lingozi.Library.Persistence;
using Lingozi.Practice;
using Lingozi.Study;
using Lingozi.Mongo;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var mongoUri = builder.Configuration.GetConnectionString("MongoDb");
var provider = builder.Configuration["Database:Provider"] ?? (string.IsNullOrWhiteSpace(mongoUri) ? "SqlServer" : "MongoDb");
var useMongo = string.Equals(provider, "MongoDb", StringComparison.OrdinalIgnoreCase);
string? connectionString = null;
if (useMongo)
{
    if (string.IsNullOrWhiteSpace(mongoUri))
        throw new InvalidOperationException("Set ConnectionStrings__MongoDb for the MongoDb provider.");

    var database = builder.Configuration["Database:MongoName"] ?? "lingozi";
    builder.Services.AddSingleton(_ => new MongoStorage(mongoUri, database));
}
else if (string.Equals(provider, "SqlServer", StringComparison.OrdinalIgnoreCase))
{
    connectionString = builder.Configuration.GetConnectionString("Lingozi");
    if (string.IsNullOrWhiteSpace(connectionString))
        throw new InvalidOperationException("Set ConnectionStrings__Lingozi for the SqlServer provider.");
}
else
{
    throw new InvalidOperationException("Database:Provider must be MongoDb or SqlServer.");
}

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddAccountsModule(connectionString, builder.Configuration);
builder.Services.AddLibraryModule(connectionString, builder.Configuration);
builder.Services.AddPracticeModule(connectionString);
if (useMongo) builder.Services.AddStudyModule();
builder.Services.AddAuthRateLimiting();
builder.Services.AddSessionCookies();
builder.Services.AddAuthorization();
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-XSRF-TOKEN";
    options.Cookie.Name = "lingozi.antiforgery";
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() || builder.Environment.EnvironmentName == "Testing"
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
});
// Next.js proxies /api/* to this API (ADR 0001), so the client IP arrives in X-Forwarded-For. Only loopback is trusted
// by default; add the reverse proxy addresses in Proxy:TrustedProxies when it runs on another host or container.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    if (builder.Configuration.GetValue<bool>("Proxy:ForwardedProtoOnly"))
    {
        // Render terminates HTTPS at its ingress. Trust only the scheme here, never a caller-supplied client IP.
        options.ForwardedHeaders = ForwardedHeaders.XForwardedProto;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
        return;
    }

    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    foreach (var address in builder.Configuration.GetSection("Proxy:TrustedProxies").Get<string[]>() ?? [])
    {
        options.KnownProxies.Add(System.Net.IPAddress.Parse(address));
    }
});
builder.Services.AddCors();
var health = builder.Services.AddHealthChecks();
if (useMongo)
{
    health.AddCheck<MongoHealthCheck>("mongodb", tags: ["ready"]);
}
else
{
    health.AddDbContextCheck<AccountsDbContext>("database", tags: ["ready"])
        .AddDbContextCheck<LibraryDbContext>("library-database", tags: ["ready"])
        .AddDbContextCheck<PracticeDbContext>("practice-database", tags: ["ready"]);
}
builder.Services.AddSingleton(TimeProvider.System);

var app = builder.Build();

if (useMongo)
{
    await using var scope = app.Services.CreateAsyncScope();
    var ct = app.Lifetime.ApplicationStopping;
    await AccountsModule.InitializeMongoAccountsAsync(scope.ServiceProvider, ct);
    await LibraryModule.InitializeMongoLibraryAsync(scope.ServiceProvider, ct);
    await PracticeModule.InitializeMongoPracticeAsync(scope.ServiceProvider, ct);
    await StudyModule.InitializeMongoStudyAsync(scope.ServiceProvider, ct);
}
else if (app.Configuration.GetValue<bool>("Database:ApplyMigrationsOnStartup"))
{
    await using var scope = app.Services.CreateAsyncScope();
    // Accounts first: the Library migration adds a foreign key to accounts.Users.
    await scope.ServiceProvider.GetRequiredService<AccountsDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<LibraryDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<PracticeDbContext>().Database.MigrateAsync();
}

if (app.Configuration.GetValue<bool>("Auth:AllowAnyCodeForDemo"))
{
    StartupLog.DemoSignInEnabled(app.Logger);
}

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors(); // No default policy: only endpoints that ask for CORS get it.
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseHsts();
}

app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false })
    // The browser calls this one address directly, without cookies, to wake a sleeping instance (ADR 0001, 2026-12-25).
    .RequireCors(policy => policy.AllowAnyOrigin().WithMethods("GET"));
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = check => check.Tags.Contains("ready") });
app.MapSystemEndpoints();
app.MapAuthEndpoints();
app.MapPasswordEndpoints();
app.MapLibraryEndpoints();
app.MapCollectionEndpoints();
app.MapPracticeEndpoints();
if (useMongo)
{
    app.MapStudyEndpoints();
    app.MapAdminEndpoints();
}

await app.RunAsync();

/// <summary>Entry point marker for WebApplicationFactory in integration tests.</summary>
public partial class Program;

internal static partial class StartupLog
{
    [LoggerMessage(Level = LogLevel.Warning,
        Message = "Auth:AllowAnyCodeForDemo is on: any 6 digits sign in as any email that has no password. Turn it off before real use.")]
    public static partial void DemoSignInEnabled(ILogger logger);
}
