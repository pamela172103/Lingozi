using System.Security.Claims;
using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Persistence;
using Lingozi.Mongo;
using Lingozi.Study;

namespace Lingozi.Api.Endpoints;

/// <summary>The admin page (ADR 0010): statistics about learner accounts, counts only, and blocking or deleting an account.</summary>
internal static partial class AdminEndpoints
{
    public static IEndpointRouteBuilder MapAdminEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin").RequireAuthorization();
        // Checked against the stored account on every request, never from the cookie or the client.
        group.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            http.Response.Headers.CacheControl = "no-store";
            var store = http.RequestServices.GetRequiredService<IAccountStore>();
            var user = Guid.TryParse(http.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? await store.ReadUserAsync(id, http.RequestAborted) : null;
            return http.RequestServices.GetRequiredService<AdminAccess>().IsAdmin(user)
                ? await next(context)
                : AuthProblems.Create(StatusCodes.Status403Forbidden, "Forbidden", "ERR-ADMIN-403-01");
        });
        group.MapGet("/overview", OverviewAsync).WithName("AdminOverview").WithSummary("Tổng quan tài khoản người học")
            .Produces<LearnerOverview>().ProducesProblem(StatusCodes.Status401Unauthorized).ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapGet("/learners", LearnersAsync).WithName("AdminLearners").WithSummary("Danh sách tài khoản người học")
            .Produces<LearnerPage>().ProducesProblem(StatusCodes.Status401Unauthorized).ProducesProblem(StatusCodes.Status403Forbidden);

        Change(group.MapPost("/learners/{id:guid}/block", BlockAsync), "AdminBlockLearner", "Khóa tài khoản; mọi phiên kết thúc ngay")
            .ProducesProblem(StatusCodes.Status404NotFound);
        Change(group.MapPost("/learners/{id:guid}/unblock", UnblockAsync), "AdminUnblockLearner", "Mở khóa tài khoản")
            .ProducesProblem(StatusCodes.Status404NotFound);
        Change(group.MapDelete("/learners/{id:guid}", DeleteAsync), "AdminDeleteLearner", "Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu học");
        return routes;
    }

    private static RouteHandlerBuilder Change(RouteHandlerBuilder route, string name, string summary) =>
        route.AddEndpointFilter<ValidateAntiforgeryFilter>().WithName(name).WithSummary(summary)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest).ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden).ProducesProblem(StatusCodes.Status409Conflict);

    private static Task<IResult> BlockAsync(Guid id, AccountAdministration accounts, HttpContext context, ILogger<AccountAdministration> logger, CancellationToken ct) =>
        SetBlockedAsync(id, true, accounts, context, logger, ct);

    private static Task<IResult> UnblockAsync(Guid id, AccountAdministration accounts, HttpContext context, ILogger<AccountAdministration> logger, CancellationToken ct) =>
        SetBlockedAsync(id, false, accounts, context, logger, ct);

    private static async Task<IResult> SetBlockedAsync(
        Guid id, bool blocked, AccountAdministration accounts, HttpContext context, ILogger logger, CancellationToken ct)
    {
        var change = await accounts.SetBlockedAsync(id, blocked, ct);
        if (change == AccountChange.NotFound) return AuthProblems.Create(StatusCodes.Status404NotFound, "Not Found", "ERR-ADMIN-404-01");
        return Finish(change, blocked ? "block" : "unblock", id, context, logger);
    }

    /// <summary>Blocks first so nothing new is written, and removes the account last: after a failure it is still listed and can be deleted again.</summary>
    private static async Task<IResult> DeleteAsync(
        Guid id, AccountAdministration accounts, IEnumerable<IAccountData> modules, HttpContext context, ILogger<AccountAdministration> logger, CancellationToken ct)
    {
        var change = await accounts.SetBlockedAsync(id, true, ct);
        if (change == AccountChange.Done)
        {
            foreach (var module in modules) await module.DeleteAccountDataAsync(id, ct);
            change = await accounts.DeleteAsync(id, ct);
        }

        // An account that is already gone is what the caller asked for.
        return Finish(change, "delete", id, context, logger);
    }

    private static IResult Finish(AccountChange change, string action, Guid id, HttpContext context, ILogger logger)
    {
        if (change == AccountChange.IsAdmin) return AuthProblems.Create(StatusCodes.Status409Conflict, "Conflict", "ERR-ADMIN-409-01");
        var adminId = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
        LogChange(logger, adminId, action, id);
        return TypedResults.NoContent();
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Admin {AdminId}: {Action} account {UserId}")]
    private static partial void LogChange(ILogger logger, string? adminId, string action, Guid userId);

    private static async Task<IResult> OverviewAsync(IAccountStore accounts, StudyStore study, AdminAccess admins, TimeProvider clock, CancellationToken ct) =>
        TypedResults.Ok(LearnerStats.Overview(await LoadAsync(accounts, study, admins, clock, ct), LearnerStats.Today(clock)));

    private static async Task<IResult> LearnersAsync(
        string? search, string? sort, int? page, IAccountStore accounts, StudyStore study, AdminAccess admins, TimeProvider clock, CancellationToken ct) =>
        TypedResults.Ok(LearnerStats.Page(await LoadAsync(accounts, study, admins, clock, ct), search, sort, page ?? 1));

    private static async Task<List<Learner>> LoadAsync(IAccountStore accounts, StudyStore study, AdminAccess admins, TimeProvider clock, CancellationToken ct)
    {
        var users = await accounts.ListUsersAsync(ct);
        return LearnerStats.Combine(users, await study.SummariesAsync(ct), admins, LearnerStats.Today(clock));
    }
}
