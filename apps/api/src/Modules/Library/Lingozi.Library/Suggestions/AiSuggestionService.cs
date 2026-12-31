using Lingozi.Library.Items;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Lingozi.Library.Suggestions;

public enum AiSuggestionOutcome
{
    Found,
    NotFound,
    LimitReached,
}

/// <summary>
/// Entries from the AI provider, remembered in process memory and limited per account and in total for each UTC day.
/// Counters and entries are lost on a restart, so the spend limit of the provider's account stays the last guard (ADR 0011).
/// </summary>
public sealed partial class AiSuggestionService(
    IAiWordProvider provider, IOptions<AiSuggestionOptions> options, TimeProvider time, ILogger<AiSuggestionService> logger) : IDisposable
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);
    private readonly MemoryCache _entries = new(new MemoryCacheOptions { SizeLimit = 10_000 });
    private readonly Lock _gate = new();
    private readonly Dictionary<Guid, int> _used = [];
    private DateOnly _day;
    private int _total;

    public bool Enabled => provider.Enabled;

    public async Task<(AiSuggestionOutcome Outcome, AiWord? Word)> GetAsync(Guid userId, string? term, CancellationToken cancellationToken)
    {
        var normalized = ItemRules.Normalize(term ?? string.Empty);
        if (!provider.Enabled || !AiWordRules.IsTerm(normalized)) return (AiSuggestionOutcome.NotFound, null);
        if (_entries.TryGetValue(normalized, out AiWord? known)) return Result(known);
        if (!TryTake(userId)) return (AiSuggestionOutcome.LimitReached, null);

        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(AiSuggestionOptions.Timeout);
            var answer = await provider.LookupAsync(normalized, timeout.Token);
            var word = answer is null ? null : AiWordRules.Check(answer);
            _entries.Set(normalized, word, new MemoryCacheEntryOptions { AbsoluteExpirationRelativeToNow = Lifetime, Size = 1 });
            return Result(word);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            // Neither the word nor the provider's message is logged (ADR 0007: no user lookups in logs).
            LogFailed(exception.GetType().Name);
            return (AiSuggestionOutcome.NotFound, null);
        }
    }

    private static (AiSuggestionOutcome, AiWord?) Result(AiWord? word) =>
        (word is null ? AiSuggestionOutcome.NotFound : AiSuggestionOutcome.Found, word);

    private bool TryTake(Guid userId)
    {
        var today = DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime);
        lock (_gate)
        {
            if (today != _day)
            {
                _day = today;
                _total = 0;
                _used.Clear();
            }

            var used = _used.GetValueOrDefault(userId);
            if (used >= options.Value.PerUserPerDay || _total >= options.Value.PerDay) return false;
            _used[userId] = used + 1;
            _total++;
            return true;
        }
    }

    public void Dispose() => _entries.Dispose();

    [LoggerMessage(Level = LogLevel.Warning, Message = "AI word source failed: {Error}")]
    private partial void LogFailed(string error);
}
