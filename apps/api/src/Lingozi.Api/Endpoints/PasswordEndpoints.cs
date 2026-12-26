using System.Security.Claims;
using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Email;
using Lingozi.Accounts.Persistence;
using Lingozi.Api.Authentication;
using Microsoft.Extensions.Options;

namespace Lingozi.Api.Endpoints;

/// <summary>Accounts with email and password: register, sign in, change and reset (ADR 0004, amended 2026-12-26).</summary>
internal static partial class PasswordEndpoints
{
    public static IEndpointRouteBuilder MapPasswordEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/auth");

        Post(group, "/register", RegisterAsync, "Register", "Tạo tài khoản bằng email và mật khẩu, rồi đăng nhập", AuthEndpoints.PasswordPolicy)
            .ProducesProblem(StatusCodes.Status409Conflict);
        Post(group, "/login", LoginAsync, "Login", "Đăng nhập bằng email và mật khẩu", AuthEndpoints.PasswordPolicy)
            .ProducesProblem(StatusCodes.Status401Unauthorized).ProducesProblem(StatusCodes.Status403Forbidden);
        Post(group, "/password", ChangeAsync, "ChangePassword", "Đổi mật khẩu; các phiên khác bị đăng xuất", AuthEndpoints.PasswordPolicy)
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized).ProducesProblem(StatusCodes.Status403Forbidden);
        Post(group, "/password/forgot", ForgotAsync, "ForgotPassword", "Gửi mã 6 số để đặt lại mật khẩu", AuthEndpoints.RequestCodePolicy)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);
        Post(group, "/password/reset", ResetAsync, "ResetPassword", "Đặt mật khẩu mới bằng mã đã gửi tới email, rồi đăng nhập", AuthEndpoints.VerifyCodePolicy)
            .ProducesProblem(StatusCodes.Status401Unauthorized).ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet("/me", MeAsync).RequireAuthorization()
            .WithName("GetCurrentUser")
            .WithSummary("Tài khoản đang đăng nhập (FR-AUTH-SES-003)")
            .Produces<CurrentUserResponse>()
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        return routes;
    }

    private static RouteHandlerBuilder Post(RouteGroupBuilder group, string path, Delegate handler, string name, string summary, string policy) =>
        group.MapPost(path, handler)
            .AddEndpointFilter<ValidateAntiforgeryFilter>()
            .RequireRateLimiting(policy)
            .WithName(name)
            .WithSummary(summary)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

    private static async Task<IResult> RegisterAsync(
        PasswordRequest? body, PasswordSignInService service, HttpContext context, ILogger<PasswordRequest> logger, CancellationToken cancellationToken) =>
        await FinishAsync(await service.RegisterAsync(body?.Email, body?.Password, cancellationToken), context, logger);

    private static async Task<IResult> LoginAsync(
        PasswordRequest? body, PasswordSignInService service, HttpContext context, ILogger<PasswordRequest> logger, CancellationToken cancellationToken) =>
        await FinishAsync(await service.SignInAsync(body?.Email, body?.Password, cancellationToken), context, logger);

    private static async Task<IResult> ChangeAsync(
        ChangePasswordRequest? body, PasswordSignInService service, HttpContext context, ILogger<PasswordRequest> logger, CancellationToken cancellationToken) =>
        await FinishAsync(await service.ChangeAsync(UserId(context), body?.CurrentPassword, body?.NewPassword, cancellationToken), context, logger);

    private static async Task<IResult> ForgotAsync(
        RequestEmailCodeRequest? body, LoginCodeRequestService service, DevelopmentLoginMode development, IOptions<EmailOptions> email,
        HttpContext context, CancellationToken cancellationToken)
    {
        // Never promise a mail that cannot be sent.
        if (development.Enabled || !email.Value.IsConfigured) return AuthProblems.EmailUnavailable();
        var result = await service.RequestAsync(body?.Email, cancellationToken);
        return result.Outcome switch
        {
            LoginCodeRequestOutcome.InvalidEmail => AuthProblems.InvalidEmail(),
            LoginCodeRequestOutcome.RateLimited => AuthProblems.TooManyRequests(result.RetryAfterSeconds, context.Response),
            _ => TypedResults.NoContent(), // the same whether or not the email has an account (BR-AUTH-007)
        };
    }

    private static async Task<IResult> ResetAsync(
        ResetPasswordRequest? body, LoginCodeVerifier verifier, DevelopmentLoginMode development, HttpContext context, CancellationToken cancellationToken)
    {
        if (development.Enabled) return AuthProblems.EmailUnavailable();
        if (!EmailAddressNormalizer.TryNormalize(body?.Email, out var email)) return AuthProblems.InvalidEmail();
        if (PasswordSignInService.PrepareReset(email, body?.Password) is not { } change) return AuthProblems.InvalidPassword();

        var result = await verifier.VerifyAsync(email, body?.Code, cancellationToken, change);
        switch (result.Outcome)
        {
            case LoginCodeVerifyOutcome.Succeeded:
                await SessionCookies.SignInAsync(context, result.UserId!.Value, result.Email!, result.SecurityStamp!);
                return TypedResults.NoContent();
            case LoginCodeVerifyOutcome.Mismatch:
                return AuthProblems.WrongCode(result.RemainingAttempts);
            case LoginCodeVerifyOutcome.Locked:
                return AuthProblems.CodeLocked();
            case LoginCodeVerifyOutcome.Blocked:
                return AuthProblems.AccountBlocked();
            default:
                return AuthProblems.CodeUnavailable();
        }
    }

    private static async Task<IResult> MeAsync(IAccountStore store, HttpContext context, CancellationToken cancellationToken)
    {
        context.Response.Headers.CacheControl = "no-store";
        var user = await store.ReadUserAsync(UserId(context), cancellationToken);
        return user is null ? TypedResults.Unauthorized() : TypedResults.Ok(new CurrentUserResponse(user.Email, user.PasswordHash is not null));
    }

    private static Guid UserId(HttpContext context) => Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static async Task<IResult> FinishAsync(PasswordResult result, HttpContext context, ILogger logger)
    {
        switch (result.Outcome)
        {
            case PasswordOutcome.Succeeded:
                await SessionCookies.SignInAsync(context, result.User!.Id, result.User.Email, result.User.SecurityStamp);
                return TypedResults.NoContent();
            case PasswordOutcome.InvalidEmail:
                return AuthProblems.InvalidEmail();
            case PasswordOutcome.InvalidPassword:
                return AuthProblems.InvalidPassword();
            case PasswordOutcome.EmailTaken:
                return AuthProblems.EmailTaken();
            case PasswordOutcome.NeedsEmailCode:
                return AuthProblems.NeedsEmailCode();
            case PasswordOutcome.Blocked:
                return AuthProblems.AccountBlocked();
            case PasswordOutcome.Locked:
                LogLocked(logger);
                return AuthProblems.AccountLocked(result.RetryAfterSeconds, context.Response);
            default:
                return AuthProblems.WrongCredentials();
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Password sign-in refused: account temporarily locked")]
    private static partial void LogLocked(ILogger logger);
}

public sealed record PasswordRequest(string? Email, string? Password);

/// <param name="CurrentPassword">Not needed while the account has no password yet.</param>
/// <param name="NewPassword">See <see cref="PasswordRules"/>.</param>
public sealed record ChangePasswordRequest(string? CurrentPassword, string? NewPassword);

public sealed record ResetPasswordRequest(string? Email, string? Code, string? Password);

public sealed record CurrentUserResponse(string Email, bool HasPassword);
