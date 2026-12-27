using System.Text.RegularExpressions;

namespace Lingozi.Study;

public sealed record SharedMeaning(string Text, string? Pos);

public sealed record SharedExample(string Text, string? Translation);

/// <summary>What other learners saved for a word. It never says who saved it, and notes are never part of it.</summary>
public sealed record SharedWords(IReadOnlyList<SharedMeaning> Meanings, IReadOnlyList<SharedExample> Examples)
{
    public static readonly SharedWords None = new([], []);
}

/// <summary>Chooses what to show: the choice of most learners first, then the newest.</summary>
internal static partial class SharedWordRules
{
    public const int MaxChoices = 6;

    /// <param name="saved">Newest first.</param>
    public static SharedWords Choose(IReadOnlyList<(Guid User, StudyWord Word)> saved) => new(
        [.. Rank(saved, w => w.Vi, w => IsPrivate(w.Vi)).Select(w => new SharedMeaning(w.Vi.Trim(), Clean(w.Pos)))],
        [.. Rank(saved, w => w.Ex, w => IsPrivate(w.Ex) || IsPrivate(w.ExVi)).Select(w => new SharedExample(w.Ex!.Trim(), Clean(w.ExVi)))]);

    private static IEnumerable<StudyWord> Rank(
        IReadOnlyList<(Guid User, StudyWord Word)> saved, Func<StudyWord, string?> text, Func<StudyWord, bool> isPrivate) => saved
        .Where(s => !string.IsNullOrWhiteSpace(text(s.Word)) && !isPrivate(s.Word))
        .GroupBy(s => text(s.Word)!.Trim().TrimEnd('.'), StringComparer.OrdinalIgnoreCase)
        .OrderByDescending(g => g.Select(s => s.User).Distinct().Count())
        .Take(MaxChoices)
        .Select(g => g.First().Word);

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    private static bool IsPrivate(string? text) => text is not null && Contact().IsMatch(text);

    // An address, a link or a number as long as a phone number: more likely personal than useful to someone else.
    [GeneratedRegex(@"\S@\S|https?:|www\.|\d(?:[ .\-]?\d){7,}", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex Contact();
}
