using System.Text.RegularExpressions;
using Lingozi.Library.Items;

namespace Lingozi.Library.Suggestions;

/// <summary>What may be sent to the model, and what is accepted back from it.</summary>
public static partial class AiWordRules
{
    /// <summary>Same limit as a word of the study app.</summary>
    public const int TermMax = 80;
    private const int TextMax = 400;

    /// <summary>The codes the study app stores.</summary>
    public static readonly IReadOnlyList<string> PartsOfSpeech =
        ["noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrase", "interjection", "determiner"];

    public static bool IsTerm(string normalized) => normalized.Length is > 0 and <= TermMax && Term().IsMatch(normalized);

    /// <summary>Drops the parts that break the rules; null when there is no usable meaning.</summary>
    public static AiWord? Check(AiWord word)
    {
        ArgumentNullException.ThrowIfNull(word);
        var meaning = Text(word.Meaning);
        if (meaning.Length == 0) return null;
        var example = Text(word.Example);
        return new AiWord(
            meaning,
            PartsOfSpeech.Contains(word.PartOfSpeech) ? word.PartOfSpeech : string.Empty,
            Ipa(word.BritishIpa),
            Ipa(word.AmericanIpa),
            example,
            example.Length == 0 ? string.Empty : Text(word.ExampleTranslation));
    }

    private static string Text(string? value)
    {
        var text = WhiteSpace().Replace(value ?? string.Empty, " ").Trim();
        return text.Length <= TextMax ? text : string.Empty;
    }

    private static string Ipa(string? value)
    {
        var sounds = (value ?? string.Empty).Trim().Trim('/', '[', ']').Trim();
        return sounds.Length is > 0 and <= ItemRules.IpaMax - 2 && ItemRules.IsIpa(sounds) ? $"/{sounds}/" : string.Empty;
    }

    [GeneratedRegex(@"^(?=.*[a-z])[a-z0-9 '’.,!?&/()-]+$")]
    private static partial Regex Term();

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhiteSpace();
}
