namespace Lingozi.Library.Items;

public interface IKnowledgeItems
{
    Task<CreateItemResult> CreateAsync(Guid userId, KnowledgeItemInput? input, CancellationToken ct);
    Task<CreateWordBatchResult> CreateWordBatchAsync(Guid userId, WordBatchInput input, CancellationToken ct);
    Task<ItemPage> ListAsync(Guid userId, ItemKind kind, int page, int pageSize, CancellationToken ct);
    Task<SimilarItemsResponse> FindSimilarAsync(Guid userId, ItemKind kind, string? term, CancellationToken ct);
    Task<UpdateItemResult> UpdateAsync(Guid userId, Guid id, KnowledgeItemInput? input, CancellationToken ct);
    Task<bool> DeleteAsync(Guid userId, Guid id, CancellationToken ct);
    Task<ItemDetail?> GetAsync(Guid userId, Guid id, CancellationToken ct);
    Task<List<string>> OwnMeaningsAsync(Guid userId, ItemKind kind, string normalized, CancellationToken ct);
}
