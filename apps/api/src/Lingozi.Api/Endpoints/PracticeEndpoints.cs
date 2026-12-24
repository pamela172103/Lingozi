using System.Security.Claims;
using Microsoft.AspNetCore.Http.HttpResults;
using Lingozi.Library.Collections;
using Lingozi.Library.Items;
using Lingozi.Practice;

namespace Lingozi.Api.Endpoints;

internal static class PracticeEndpoints
{
    public static IEndpointRouteBuilder MapPracticeEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/practice/typing").RequireAuthorization();
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            return await next(context);
        });

        group.MapPost("/", StartAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        group.MapGet("/{id:guid}", GetAsync);
        group.MapGet("/{id:guid}/questions/{questionId:guid}/clue", ClueAsync);
        group.MapPost("/{id:guid}/questions/{questionId:guid}", AnswerAsync)
            .AddEndpointFilter<ValidateAntiforgeryFilter>();
        return routes;
    }

    private static async Task<IResult> StartAsync(StartTyping body, TypingPractice service, IWordCollections collections, HttpContext context, CancellationToken ct)
    {
        if (body.Id == Guid.Empty || body.Count is < 1 or > 50 || body.Order is not (null or "random" or "ordered"))
        {
            return Problem(400, "ERR-PRAC-400-01");
        }

        var userId = UserId(context);
        if (body.CollectionId is { } id && !await collections.ExistsAsync(userId, id, ct))
        {
            return Problem(404, "ERR-PRAC-404-01");
        }

        var session = await service.StartAsync(userId, body.Id, body.Count, body.CollectionId, body.Order == "ordered", ct);
        return session is null ? Problem(422, "ERR-PRAC-422-01") : TypedResults.Ok(session);
    }

    private static async Task<IResult> GetAsync(Guid id, TypingPractice service, HttpContext context, CancellationToken ct)
    {
        var session = await service.GetAsync(UserId(context), id, ct);
        return session is null ? Problem(404, "ERR-PRAC-404-01") : TypedResults.Ok(session);
    }

    private static async Task<IResult> ClueAsync(Guid id, Guid questionId, int letters, TypingPractice service, HttpContext context, CancellationToken ct)
    {
        if (letters is < 0 or > 3)
        {
            return Problem(400, "ERR-PRAC-400-01");
        }

        var clue = await service.ClueAsync(UserId(context), id, questionId, letters, ct);
        return clue is null ? Problem(404, "ERR-PRAC-404-01") : TypedResults.Ok(clue);
    }

    private static async Task<IResult> AnswerAsync(Guid id, Guid questionId, SubmitTyping body, TypingPractice service, HttpContext context, CancellationToken ct)
    {
        // Null means an explicit skip; empty input is not a submitted guess.
        if (body.Answer is { } answer && (answer.Length > ItemRules.TermMax || string.IsNullOrWhiteSpace(answer)))
        {
            return Problem(400, "ERR-PRAC-400-01");
        }

        var session = await service.AnswerAsync(UserId(context), id, questionId, body.Answer ?? string.Empty, ct);
        return session is null ? Problem(404, "ERR-PRAC-404-01") : TypedResults.Ok(session);
    }

    private static Guid UserId(HttpContext context) => Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static ProblemHttpResult Problem(int status, string code) =>
        TypedResults.Problem(statusCode: status, extensions: new Dictionary<string, object?> { ["code"] = code });

    internal sealed record StartTyping(Guid Id, int Count, Guid? CollectionId, string? Order);
    internal sealed record SubmitTyping(string? Answer);
}
