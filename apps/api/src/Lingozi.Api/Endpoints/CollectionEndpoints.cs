using System.Security.Claims;
using Lingozi.Library.Collections;

namespace Lingozi.Api.Endpoints;

internal static class CollectionEndpoints
{
    public static IEndpointRouteBuilder MapCollectionEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/library/collections").RequireAuthorization();
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            return await next(context);
        });
        group.MapGet("/", async (IWordCollections service, HttpContext context, CancellationToken ct) =>
            TypedResults.Ok(await service.ListAsync(User(context), ct)));
        group.MapGet("/{id:guid}", DetailAsync);
        group.MapPost("/", CreateAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        group.MapPut("/{id:guid}", UpdateAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        group.MapDelete("/{id:guid}", DeleteAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        group.MapPut("/{id:guid}/words/{wordId:guid}", AddAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        group.MapDelete("/{id:guid}/words/{wordId:guid}", RemoveAsync).AddEndpointFilter<ValidateAntiforgeryFilter>();
        return routes;
    }

    private static async Task<IResult> DetailAsync(Guid id, int? page, int? pickPage, string? q, IWordCollections service, HttpContext context, CancellationToken ct)
    {
        if (q?.Length > 100)
        {
            return Result(CollectionWrite.Invalid);
        }

        var detail = await service.DetailAsync(User(context), id, page ?? 1, pickPage ?? 1, q, ct);
        return detail is null ? Result(CollectionWrite.NotFound) : TypedResults.Ok(detail);
    }

    private static async Task<IResult> CreateAsync(CollectionInput body, IWordCollections service, HttpContext context, CancellationToken ct) =>
        Result(await service.SaveAsync(User(context), body.Id, body.Name, body.Description, null, true, ct));

    private static async Task<IResult> UpdateAsync(Guid id, CollectionInput body, IWordCollections service, HttpContext context, CancellationToken ct) =>
        Result(await service.SaveAsync(User(context), id, body.Name, body.Description, body.Version, false, ct));

    private static async Task<IResult> DeleteAsync(Guid id, IWordCollections service, HttpContext context, CancellationToken ct) =>
        Result(await service.DeleteAsync(User(context), id, ct));

    private static async Task<IResult> AddAsync(Guid id, Guid wordId, IWordCollections service, HttpContext context, CancellationToken ct) =>
        Result(await service.SetMemberAsync(User(context), id, wordId, true, ct));

    private static async Task<IResult> RemoveAsync(Guid id, Guid wordId, IWordCollections service, HttpContext context, CancellationToken ct) =>
        Result(await service.SetMemberAsync(User(context), id, wordId, false, ct));

    private static IResult Result(CollectionWrite outcome) => outcome switch
    {
        CollectionWrite.Saved => TypedResults.NoContent(),
        CollectionWrite.NotFound => TypedResults.NotFound(),
        CollectionWrite.Duplicate => TypedResults.Problem(statusCode: 409, extensions: new Dictionary<string, object?> { ["code"] = "ERR-ORG-409-01" }),
        CollectionWrite.Stale => TypedResults.Problem(statusCode: 409, extensions: new Dictionary<string, object?> { ["code"] = "ERR-ORG-409-02" }),
        _ => TypedResults.BadRequest(),
    };

    private static Guid User(HttpContext context) => Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    internal sealed record CollectionInput(Guid Id, string? Name, string? Description, string? Version);
}
