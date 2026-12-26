using System.Security.Claims;
using Lingozi.Accounts.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace Lingozi.Api.Authentication;

/// <summary>The sign-in session cookie (ADR 0004): HttpOnly, Secure, SameSite=Lax, 14 days, sliding.</summary>
public static class SessionCookies
{
    public const string Name = "__Host-lingozi.session";
    private const string StampClaim = "lingozi:stamp";
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(14);

    public static IServiceCollection AddSessionCookies(this IServiceCollection services) =>
        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
            .AddCookie(options =>
            {
                options.Cookie.Name = Name;
                options.Cookie.HttpOnly = true;
                options.Cookie.SameSite = SameSiteMode.Lax;
                options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
                options.Cookie.Path = "/";
                options.ExpireTimeSpan = Lifetime;
                options.SlidingExpiration = true;
                // The API answers JSON clients: 401/403 instead of a redirect to a login page (the web app redirects itself).
                options.Events.OnRedirectToLogin = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return Task.CompletedTask;
                };
                options.Events.OnValidatePrincipal = ValidateAsync;
                options.Events.OnRedirectToAccessDenied = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return Task.CompletedTask;
                };
            })
            .Services;

    public static Task SignInAsync(HttpContext context, Guid userId, string email, string securityStamp)
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Email, email),
            new Claim(StampClaim, securityStamp),
        ], CookieAuthenticationDefaults.AuthenticationScheme));
        return context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal, new AuthenticationProperties
        {
            IsPersistent = true,
            ExpiresUtc = DateTimeOffset.UtcNow.Add(Lifetime),
            AllowRefresh = true,
        });
    }

    /// <summary>
    /// Ends the session when the account is gone or its password changed since. A session from before 2026-12-26 has no stamp;
    /// it lasts until the account gets a password.
    /// </summary>
    private static async Task ValidateAsync(CookieValidatePrincipalContext context)
    {
        var store = context.HttpContext.RequestServices.GetRequiredService<IAccountStore>();
        var user = Guid.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? await store.ReadUserAsync(id, context.HttpContext.RequestAborted)
            : null;
        var stamp = context.Principal?.FindFirstValue(StampClaim);
        if (user is { BlockedAt: null } && (stamp is null ? user.PasswordHash is null : string.Equals(stamp, user.SecurityStamp, StringComparison.Ordinal))) return;

        context.RejectPrincipal();
        await context.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    }
}
