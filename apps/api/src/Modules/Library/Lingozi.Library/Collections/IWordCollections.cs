namespace Lingozi.Library.Collections;

public sealed record PracticeExample(string Text, string? Translation);
public sealed record PracticeWord(Guid Id, string Term, string Meaning, string? PartOfSpeech, PracticeExample? Example);

public interface IWordCollections
{
    Task<bool> ExistsAsync(Guid userId, Guid id, CancellationToken ct);
    Task<IReadOnlyList<CollectionSummary>> ListAsync(Guid userId, CancellationToken ct);
    Task<CollectionDetail?> DetailAsync(Guid userId, Guid id, int page, int pickPage, string? search, CancellationToken ct);
    Task<CollectionWrite> SaveAsync(Guid userId, Guid id, string? name, string? description, string? version, bool isNew, CancellationToken ct);
    Task<CollectionWrite> DeleteAsync(Guid userId, Guid id, CancellationToken ct);
    Task<CollectionWrite> SetMemberAsync(Guid userId, Guid id, Guid itemId, bool add, CancellationToken ct);
    Task<List<PracticeWord>> PracticeWordsAsync(Guid userId, Guid? collectionId, int count, bool ordered, CancellationToken ct);
}
