namespace Lingozi.Library.Items;

public sealed record ExportedWordGroup(Guid Id, string Name, DateTime CreatedAt);
public sealed record ExportedWord(
    Guid Id, string Term, string? Meaning, string? Ipa, string? PartOfSpeech, string? Note,
    IReadOnlyList<ExampleView> Examples, IReadOnlyList<Guid> CollectionIds, DateTime CreatedAt);
public sealed record WordExport(IReadOnlyList<ExportedWordGroup> Collections, IReadOnlyList<ExportedWord> Words);

/// <summary>Reads all words of one account so the Study module can copy them once (ADR 0009). MongoDB only.</summary>
public interface IWordExport
{
    Task<WordExport> ExportWordsAsync(Guid userId, CancellationToken ct);
}
