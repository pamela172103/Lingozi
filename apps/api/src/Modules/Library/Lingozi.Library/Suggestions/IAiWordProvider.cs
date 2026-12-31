namespace Lingozi.Library.Suggestions;

/// <param name="PartOfSpeech">One of <see cref="AiWordRules.PartsOfSpeech"/>, or empty.</param>
/// <param name="BritishIpa">With slashes, or empty.</param>
/// <param name="AmericanIpa">With slashes, or empty.</param>
public sealed record AiWord(
    string Meaning, string PartOfSpeech, string BritishIpa, string AmericanIpa, string Example, string ExampleTranslation);

/// <summary>Writes a dictionary entry for a word or phrase. Only the term is sent. Throws on transport or format errors.</summary>
public interface IAiWordProvider
{
    bool Enabled { get; }

    /// <returns>The entry, or null when the term is not English or the model declines.</returns>
    Task<AiWord?> LookupAsync(string term, CancellationToken cancellationToken);
}
