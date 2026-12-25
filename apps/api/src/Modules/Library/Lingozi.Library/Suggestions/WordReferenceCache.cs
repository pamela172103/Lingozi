using Microsoft.Extensions.Caching.Memory;

namespace Lingozi.Library.Suggestions;

/// <summary>
/// Remembers recent source answers in process memory only, so typing the same word again does not ask the source again.
/// Holds no user data, is never written to the database (ADR 0007), and drops entries after an hour or when full.
/// </summary>
public sealed class WordReferenceCache : IDisposable
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);
    private const int MaxWords = 2000;
    private readonly MemoryCache _cache = new(new MemoryCacheOptions { SizeLimit = MaxWords });

    /// <summary>Failures and timeouts throw, so they are not remembered; "word not found" (null) is.</summary>
    public async Task<WordReference?> LookupAsync(IWordReferenceProvider provider, string word, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(provider);
        var key = (provider.Name, word);
        if (_cache.TryGetValue(key, out WordReference? known))
        {
            return known;
        }

        var reference = await provider.LookupAsync(word, cancellationToken);
        _cache.Set(key, reference, new MemoryCacheEntryOptions { AbsoluteExpirationRelativeToNow = Lifetime, Size = 1 });
        return reference;
    }

    public void Dispose() => _cache.Dispose();
}
