using System.Text.RegularExpressions;
using Lingozi.Library.Items;

namespace Lingozi.Study;

/// <summary>Turns the words saved in the earlier library (FEAT-02, FEAT-03) into sets and words of the new web app. The originals stay as they are.</summary>
internal static partial class LibraryImport
{
    private const string LooseWordsName = "Từ đã lưu trước đây";

    private static readonly Dictionary<string, string> PartsOfSpeech = new(StringComparer.Ordinal)
    {
        ["Danh từ"] = "noun", ["Động từ"] = "verb", ["Tính từ"] = "adjective", ["Trạng từ"] = "adverb",
        ["Giới từ"] = "preposition", ["Liên từ"] = "conjunction", ["Thán từ"] = "interjection", ["Cụm từ"] = "phrase",
    };

    public static (List<StudySet> Sets, List<StudyWord> Words) Convert(WordExport export)
    {
        var sets = new List<StudySet>();
        var words = new Dictionary<(string Set, string Term), StudyWord>();
        var known = export.Collections.Select(c => c.Id).ToHashSet();
        foreach (var collection in export.Collections)
            Add(collection.Id.ToString("N"), collection.Name, collection.CreatedAt, export.Words.Where(w => w.CollectionIds.Contains(collection.Id)), keepEmpty: true);
        Add("saved-before", LooseWordsName, DateTime.UnixEpoch, export.Words.Where(w => !w.CollectionIds.Any(known.Contains)), keepEmpty: false);
        return (sets, [.. words.Values]);

        void Add(string setId, string name, DateTime created, IEnumerable<ExportedWord> members, bool keepEmpty)
        {
            var before = words.Count;
            foreach (var item in members.OrderBy(w => w.CreatedAt))
            {
                if (string.IsNullOrWhiteSpace(item.Meaning)) continue;
                var word = ToWord(item, setId, words.Count);
                var key = (setId, word.En.ToLowerInvariant());
                // The new app keeps one entry per word in a set: join the meanings of repeated ones.
                words[key] = !words.TryGetValue(key, out var same) ? word
                    : same.Vi.Split("; ").Contains(word.Vi) ? same : same with { Vi = Text($"{same.Vi}; {word.Vi}") };
            }

            if (keepEmpty || words.Count > before) sets.Add(new(setId, Text(name, StudyRules.NameMax), "", "", null, Millis(created)));
        }
    }

    private static StudyWord ToWord(ExportedWord item, string setId, int number)
    {
        var first = item.Examples.Count > 0 ? item.Examples[0] : null;
        var more = item.Examples.Skip(1).Select(e => string.IsNullOrWhiteSpace(e.Translation) ? e.Text : $"{e.Text} ({e.Translation})").ToList();
        var note = string.Join(" ", new[] { item.Note, more.Count > 0 ? "Ví dụ khác: " + string.Join(" | ", more) : null }.Where(t => !string.IsNullOrWhiteSpace(t)));
        return new(
            $"old-{number}-{item.Id:N}", setId, Text(item.Term, StudyRules.TermMax), Text(item.Meaning), Text(item.Ipa),
            PartsOfSpeech.GetValueOrDefault(item.PartOfSpeech ?? "", ""), Text(first?.Text), Text(first?.Translation), Text(note), "",
            0, 0, 0, 0, Millis(item.CreatedAt), 0);
    }

    private static string Text(string? value, int max = StudyRules.TextMax)
    {
        var text = WhiteSpace().Replace(value ?? "", " ").Trim();
        if (text.Length <= max) return text;
        // Never cut an emoji or another two-part character in half.
        return text[..(char.IsHighSurrogate(text[max - 1]) ? max - 1 : max)].TrimEnd();
    }

    private static long Millis(DateTime utc) => Math.Max(0, new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)).ToUnixTimeMilliseconds());

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhiteSpace();
}
