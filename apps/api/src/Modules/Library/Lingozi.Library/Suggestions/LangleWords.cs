using System.Text.Json;
using Lingozi.Library.Items;
using Microsoft.Extensions.Hosting;

namespace Lingozi.Library.Suggestions;

/// <summary>
/// Short Vietnamese meanings from the Langle en-vi files embedded in this assembly (CC BY-SA 4.0, see Suggestions/Data/langle-en-vi).
/// Read once into memory: no request goes out and nothing is written to the database.
/// </summary>
public sealed class LangleWords
{
    private const string ResourcePrefix = "langle-en-vi/";
    private readonly Lazy<Dictionary<string, List<ReferenceMeaning>>> _entries = new(Load);

    /// <param name="normalized">The term after <see cref="ItemRules.Normalize"/>.</param>
    public IReadOnlyList<ReferenceMeaning> Lookup(string normalized) =>
        _entries.Value.TryGetValue(normalized, out var meanings) ? meanings : [];

    private static Dictionary<string, List<ReferenceMeaning>> Load()
    {
        var entries = new Dictionary<string, List<ReferenceMeaning>>(48_000, StringComparer.Ordinal);
        foreach (var file in (string[])["dict-1.json", "dict-2.json"])
        {
            using var document = Read(file);
            foreach (var entry in document.RootElement.EnumerateObject())
            {
                AddMeanings(entries, ItemRules.Normalize(entry.Name), entry.Value);
            }
        }

        // Words written with a capital ("Monday", "NATO"). They fill gaps; an ordinary word gains only real words such as
        // "March" for "march", never the abbreviation "US" for "us".
        var known = entries.Keys.ToHashSet(StringComparer.Ordinal);
        using var capitals = Read("capital.json");
        foreach (var entry in capitals.RootElement.EnumerateObject())
        {
            var term = ItemRules.Normalize(entry.Name);
            if (!known.Contains(term)
                || (entry.Value.GetArrayLength() > 2 && entry.Value[2].ValueEquals("word") && entry.Name.Length > 1 && entry.Name[1..].All(c => !char.IsUpper(c))))
            {
                AddMeanings(entries, term, entry.Value);
            }
        }

        return entries;
    }

    private static JsonDocument Read(string file)
    {
        using var stream = typeof(LangleWords).Assembly.GetManifestResourceStream(ResourcePrefix + file)
            ?? throw new InvalidOperationException($"Missing embedded dictionary file {file}.");
        return JsonDocument.Parse(stream);
    }

    /// <summary>An entry is <c>[[[part of speech, meaning, English gloss?], ...], source, ...]</c>, most common sense first.</summary>
    private static void AddMeanings(Dictionary<string, List<ReferenceMeaning>> entries, string term, JsonElement entry)
    {
        if (!entries.TryGetValue(term, out var meanings))
        {
            entries[term] = meanings = [];
        }

        foreach (var sense in entry[0].EnumerateArray())
        {
            var meaning = new ReferenceMeaning(sense[1].GetString()!, Label(sense[0].GetString()));
            if (!meanings.Contains(meaning) && meanings.Count(m => m.PartOfSpeech == meaning.PartOfSpeech) < SuggestionService.MaxMeanings)
            {
                meanings.Add(meaning);
            }
        }
    }

    private static string Label(string? part) => part switch
    {
        "noun" or "proper noun" => "Danh từ",
        "verb" or "auxiliary" => "Động từ",
        "adjective" => "Tính từ",
        "adverb" => "Trạng từ",
        "preposition" or "postposition" => "Giới từ",
        "conjunction" => "Liên từ",
        "interjection" => "Thán từ",
        "phrase" or "proverb" or "prepositional phrase" => "Cụm từ",
        _ => "Khác",
    };
}

/// <summary>Reads the dictionary in the background at startup, so the first user does not wait for it.</summary>
internal sealed class LangleWarmUp(LangleWords dictionary) : BackgroundService
{
    protected override Task ExecuteAsync(CancellationToken stoppingToken) => Task.Run(() => dictionary.Lookup("a"), stoppingToken);
}
