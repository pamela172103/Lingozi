using System.Text.Json;
using System.Text.RegularExpressions;

namespace Lingozi.Study;

/// <summary>Limits of the study data. The web app keeps to the same ones (public/app/js/store.js, <c>W.tidy</c>).</summary>
public static partial class StudyRules
{
    public const int MaxWords = 10_000;
    public const int MaxSets = 500;
    public const int MaxGrammar = 10_000;
    public const int MaxLinkedWords = 50;
    /// <summary>The web app keeps 300; the rest is room for two devices adding at the same time.</summary>
    public const int MaxMistakes = 1_000;
    public const int MaxWordsPerRequest = 1_000;
    /// <summary>From this level on, the web app calls a word learned (<c>W.learned</c> in store.js).</summary>
    public const int LearnedLevel = 3;
    public const int TermMax = 80;
    public const int TextMax = 400;
    public const int NameMax = 100;
    public const int ProfileMax = 256 * 1024;

    /// <summary>The largest whole number JavaScript keeps exact.</summary>
    private const long NumberMax = 9_007_199_254_740_991;

    public static bool IsValid(StudyChanges changes)
    {
        ArgumentNullException.ThrowIfNull(changes);
        return changes.RequestId != Guid.Empty
            && (changes.Sets?.Count ?? 0) <= MaxSets && (changes.Words?.Count ?? 0) <= MaxWordsPerRequest
            && (changes.RemovedSets?.Count ?? 0) <= MaxSets && (changes.RemovedWords?.Count ?? 0) <= MaxWords
            && (changes.RemovedSets ?? []).All(IsId) && (changes.RemovedWords ?? []).All(IsId)
            && Unique(changes.Sets?.Select(s => s?.Id)) && Unique(changes.Words?.Select(w => w?.Id))
            && (changes.Sets ?? []).All(IsValid) && (changes.Words ?? []).All(IsValid)
            && (changes.Grammar?.Count ?? 0) <= MaxWordsPerRequest && (changes.Mistakes?.Count ?? 0) <= MaxMistakes
            && (changes.RemovedGrammar?.Count ?? 0) <= MaxGrammar && (changes.RemovedMistakes?.Count ?? 0) <= MaxMistakes
            && (changes.RemovedGrammar ?? []).All(IsId) && (changes.RemovedMistakes ?? []).All(IsId)
            && Unique(changes.Grammar?.Select(g => g?.Id)) && Unique(changes.Mistakes?.Select(m => m?.Id))
            && (changes.Grammar ?? []).All(IsValid) && (changes.Mistakes ?? []).All(IsValid)
            && (changes.Profile is not { } profile || IsProfile(profile));
    }

    private static bool IsValid(StudySet? set) =>
        set is not null && IsId(set.Id) && Required(set.Name, NameMax) && Optional(set.Folder, NameMax) && Optional(set.Topic, NameMax)
        && (string.IsNullOrEmpty(set.Color) || Color().IsMatch(set.Color)) && IsTime(set.Created);

    private static bool IsValid(StudyWord? word) =>
        word is not null && IsId(word.Id) && IsId(word.Set) && Required(word.En, TermMax) && Required(word.Vi, TextMax)
        && Optional(word.Ipa, TextMax) && Optional(word.Pos, NameMax) && Optional(word.Ex, TextMax) && Optional(word.ExVi, TextMax)
        && Optional(word.Note, TextMax) && Optional(word.Pic, TextMax)
        && word.Lv is >= 0 and <= 5 && word.Ok >= 0 && word.Bad >= 0 && IsTime(word.Due) && IsTime(word.Created) && IsTime(word.Last);

    private static bool IsValid(StudyGrammar? grammar) =>
        grammar is not null && IsId(grammar.Id) && (grammar.Words?.Count ?? 0) <= MaxLinkedWords && (grammar.Words ?? []).All(IsId)
        && grammar.Lv is >= 0 and <= 5 && grammar.Ok >= 0 && grammar.Bad >= 0 && IsTime(grammar.Due) && IsTime(grammar.Last);

    private static bool IsValid(StudyMistake? mistake) =>
        mistake is not null && IsId(mistake.Id) && IsId(mistake.Kind)
        && (string.IsNullOrEmpty(mistake.Word) || IsId(mistake.Word)) && (string.IsNullOrEmpty(mistake.Gram) || IsId(mistake.Gram))
        && Required(mistake.En, TextMax) && Required(mistake.Ans, TextMax) && Optional(mistake.Vi, TextMax) && Optional(mistake.Formula, TextMax)
        && Optional(mistake.Ex, TextMax) && Optional(mistake.ExVi, TextMax) && Optional(mistake.Gap, TextMax) && Optional(mistake.Said, TextMax)
        && mistake.N >= 0 && IsTime(mistake.Last) && IsTime(mistake.Done);

    private static bool IsProfile(JsonElement profile) =>
        profile.ValueKind == JsonValueKind.Object && profile.GetRawText().Length <= ProfileMax && HasPlainKeys(profile);

    // "$" starts a MongoDB operator, so it is never accepted as a field name.
    private static bool HasPlainKeys(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.Object => value.EnumerateObject().All(p => !p.Name.StartsWith('$') && !p.Name.Contains('\0', StringComparison.Ordinal) && HasPlainKeys(p.Value))
            && value.EnumerateObject().Select(p => p.Name).Distinct(StringComparer.Ordinal).Count() == value.EnumerateObject().Count(),
        JsonValueKind.Array => value.EnumerateArray().All(HasPlainKeys),
        _ => true,
    };

    private static bool Unique(IEnumerable<string?>? ids) => ids is null || ids.GroupBy(id => id, StringComparer.Ordinal).All(g => g.Count() == 1);
    private static bool IsId(string? id) => id is not null && Id().IsMatch(id);
    private static bool Required(string? text, int max) => !string.IsNullOrWhiteSpace(text) && text.Length <= max;
    private static bool Optional(string? text, int max) => text is null || text.Length <= max;
    private static bool IsTime(long value) => value is >= 0 and <= NumberMax;

    [GeneratedRegex(@"\A[A-Za-z0-9_-]{1,64}\z")]
    private static partial Regex Id();

    [GeneratedRegex(@"\A#[0-9A-Fa-f]{6}\z")]
    private static partial Regex Color();
}
