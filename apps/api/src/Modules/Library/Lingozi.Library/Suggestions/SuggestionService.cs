using Lingozi.Library.Items;
using Microsoft.Extensions.Logging;

namespace Lingozi.Library.Suggestions;

public sealed record SuggestedIpa(string Value, string Source);

public sealed record SuggestedMeaning(string Text, string Source);

/// <summary>What the form shows while the user types (srs US-LIB-08 and US-LIB-09). Nothing here is written to the database.</summary>
public sealed record SuggestionsResponse(
    SuggestedIpa? Ipa,
    bool SourceEnabled,
    bool SourceAvailable,
    IReadOnlyList<SuggestedMeaning> Meanings,
    IReadOnlyList<ReferenceExample> Examples)
{
    public string? Provider { get; init; }
}

/// <summary>
/// BR-LIB-014 and BR-LIB-015: suggestions come from the user's own items of the same kind, and from the outside source when it is enabled.
/// The outside lookup has a 3-second limit; a failure or timeout only sets <c>SourceAvailable</c> to false.
/// </summary>
public sealed partial class SuggestionService(IKnowledgeItems items, IWordReferenceProvider provider, WordReferenceCache cache, ILogger<SuggestionService> logger)
{
    public const int MaxMeanings = 5;
    public const int MaxExamples = 5;

    public async Task<SuggestionsResponse> GetAsync(Guid userId, ItemKind kind, string? term, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(term))
        {
            return new SuggestionsResponse(null, provider.Enabled, false, [], []);
        }

        var normalized = ItemRules.Normalize(term);
        // The database and the outside source do not depend on each other, so the user waits only for the slower one.
        var lookup = LookupAsync(normalized, cancellationToken);
        var ownMeanings = items.OwnMeaningsAsync(userId, kind, normalized, cancellationToken);
        await Task.WhenAll(lookup, ownMeanings);
        var (available, reference) = await lookup;
        var own = (await ownMeanings)
            .Distinct()
            .Take(MaxMeanings)
            .ToList();

        var meanings = own.Select(text => new SuggestedMeaning(text, "own")).ToList();
        var examples = new List<ReferenceExample>();
        SuggestedIpa? ipa = null;

        if (reference is not null)
        {
            if (kind == ItemKind.Word && reference.BritishIpa is not null)
            {
                ipa = new SuggestedIpa(reference.BritishIpa, "dictionary");
            }

            foreach (var example in reference.Examples)
            {
                if (examples.Count >= MaxExamples) break;
                var text = example.Text.Trim();
                var translation = ItemRules.Clean(example.Translation);
                if (text.Length is > 0 and <= ItemRules.ExampleTextMax
                    && (translation is null || translation.Length <= ItemRules.ExampleTranslationMax)
                    && !examples.Any(e => string.Equals(e.Text, text, StringComparison.OrdinalIgnoreCase)))
                {
                    examples.Add(new ReferenceExample(text, translation));
                }
            }

            foreach (var meaning in reference.VietnameseMeanings)
            {
                if (meanings.Count >= MaxMeanings) break;
                if (!meanings.Any(m => string.Equals(m.Text, meaning, StringComparison.OrdinalIgnoreCase)))
                {
                    meanings.Add(new SuggestedMeaning(meaning, "dictionary"));
                }
            }
        }

        return new SuggestionsResponse(ipa, provider.Enabled, available, meanings, examples) { Provider = provider.Name };
    }

    /// <summary>Asks the source within its time limit. A failure or timeout is reported as "not available", never thrown (BR-LIB-015).</summary>
    private async Task<(bool Available, WordReference? Reference)> LookupAsync(string normalized, CancellationToken cancellationToken)
    {
        if (!provider.Enabled)
        {
            return (false, null);
        }

        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(PronunciationOptions.Timeout);
            // Only the word goes out, lower case and trimmed; nothing about the user (ADR 0007).
            return (true, await cache.LookupAsync(provider, normalized, timeout.Token));
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            LogTimeout(provider.Name);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The word itself is not logged (ADR 0007: no user lookups in logs).
            LogFailed(provider.Name, exception.GetType().Name);
        }

        return (false, null);
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Word source {Source} timed out")]
    private partial void LogTimeout(string source);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Word source {Source} failed: {Error}")]
    private partial void LogFailed(string source, string error);
}
