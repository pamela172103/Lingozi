using System.Security.Claims;
using Lingozi.Accounts.Persistence;
using Lingozi.Library.Items;
using Lingozi.Study;

namespace Lingozi.Api.Endpoints;

/// <summary>Loads and saves the word sets and progress of the signed-in account (ADR 0009).</summary>
internal static class StudyEndpoints
{
    private const long MaxBody = 16 * 1024 * 1024;

    public static IEndpointRouteBuilder MapStudyEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/study").RequireAuthorization();
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            return await next(context);
        });
        group.MapGet("/", LoadAsync).WithName("LoadStudy").Produces<StudySnapshot>().Produces(StatusCodes.Status204NoContent);
        group.MapPost("/changes", SaveAsync).AddEndpointFilter<ValidateAntiforgeryFilter>()
            .WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(MaxBody))
            .WithName("SaveStudy").Produces<SavedStudy>()
            .ProducesProblem(StatusCodes.Status400BadRequest).ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status409Conflict).ProducesProblem(StatusCodes.Status422UnprocessableEntity);
        group.MapGet("/grammar", GrammarAsync).WithName("StudyGrammar").WithSummary("Mọi cấu trúc ngữ pháp kèm ví dụ, để tự sinh bài tập")
            .Produces<IReadOnlyList<ExportedGrammar>>().ProducesProblem(StatusCodes.Status401Unauthorized);
        group.MapGet("/shared", SharedAsync).WithName("SharedWords").WithSummary("Nghĩa và ví dụ người học khác đã lưu cho một từ")
            .Produces<SharedWords>().ProducesProblem(StatusCodes.Status401Unauthorized);
        return routes;
    }

    private static async Task<IResult> LoadAsync(long? since, StudyStore store, HttpContext context, CancellationToken ct)
    {
        var data = await store.LoadAsync(UserId(context), context.User.FindFirstValue(ClaimTypes.Email), since, ct);
        return data is null ? TypedResults.NoContent() : TypedResults.Ok(data);
    }

    private static async Task<IResult> GrammarAsync(StudyStore store, HttpContext context, CancellationToken ct) =>
        TypedResults.Ok(await store.GrammarAsync(UserId(context), ct));

    private static async Task<IResult> SharedAsync(string? term, StudyStore store, IAccountStore accounts, HttpContext context, CancellationToken ct) =>
        TypedResults.Ok(await store.SharedAsync(UserId(context), term,
            async (id, token) => await accounts.ReadUserAsync(id, token) is { BlockedAt: null }, ct));

    private static async Task<IResult> SaveAsync(StudyChanges body, StudyStore store, HttpContext context, CancellationToken ct)
    {
        var userId = UserId(context);
        if (body.Account != userId) return Problem(StatusCodes.Status403Forbidden, "ERR-STUDY-403-01");

        var result = await store.SaveAsync(userId, body, ct);
        return result.Outcome switch
        {
            StudyWriteOutcome.Saved => TypedResults.Ok(new SavedStudy(result.Version)),
            StudyWriteOutcome.Stale => Problem(StatusCodes.Status409Conflict, "ERR-STUDY-409-01"),
            StudyWriteOutcome.LimitReached => Problem(StatusCodes.Status422UnprocessableEntity, "ERR-STUDY-422-01"),
            _ => Problem(StatusCodes.Status400BadRequest, "ERR-STUDY-400-01"),
        };
    }

    private static Guid UserId(HttpContext context) => Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static Microsoft.AspNetCore.Http.HttpResults.ProblemHttpResult Problem(int status, string code) =>
        TypedResults.Problem(statusCode: status, extensions: new Dictionary<string, object?> { ["code"] = code });

    internal sealed record SavedStudy(long Version);
}
