using System.Security.Claims;
using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Persistence;
using Lingozi.Study;

namespace Lingozi.Api.Endpoints;

/// <summary>Statistics about learner accounts for the admin page (ADR 0010). Read only, counts only.</summary>
internal static class AdminEndpoints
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
        return routes;
    }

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
