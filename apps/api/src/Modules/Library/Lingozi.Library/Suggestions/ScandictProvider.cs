using System.Net;
using System.Text.RegularExpressions;
using AngleSharp.Dom;
using AngleSharp.Html.Parser;

namespace Lingozi.Library.Suggestions;

/// <summary>Reads Scandict's public Vietnamese lookup page; no browser, scripts or subresources are executed.</summary>
public sealed partial class ScandictProvider(HttpClient client) : IWordReferenceProvider
{
    public string Name => "scandict";
    public bool Enabled => true;
    private const int MaxBodyBytes = 1_048_576;

    /// <summary>Main-sense definitions shown before a short gloss that may belong to another part of speech.</summary>
    private const int DefinitionsBeforeDoubtfulGloss = 3;

    public async Task<WordReference?> LookupAsync(string word, CancellationToken cancellationToken)
    {
        var uri = new Uri($"https://scandict.com/search-redirect?q={Uri.EscapeDataString(word)}");
        for (var redirects = 0; redirects <= 3; redirects++)
        {
            using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            if ((int)response.StatusCode is >= 300 and < 400)
            {
                var location = response.Headers.Location ?? throw new HttpRequestException("Missing lookup redirect.");
                var next = new Uri(uri, location);
                if (next.Scheme != Uri.UriSchemeHttps || next.Host != "scandict.com" || next.Port != 443
                    || next.UserInfo.Length != 0 || !(next.AbsolutePath.StartsWith("/dictionary/", StringComparison.Ordinal)
                    || next.AbsolutePath == "/search"))
                    throw new HttpRequestException("Unexpected lookup redirect.");
                uri = next;
                continue;
            }
            if (response.StatusCode == HttpStatusCode.NotFound) return null;
            response.EnsureSuccessStatusCode();
            if (response.Content.Headers.ContentLength > MaxBodyBytes)
                throw new HttpRequestException("Lookup response too large.");
            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var buffer = new MemoryStream();
            var chunk = new byte[8192];
            int count;
            while ((count = await stream.ReadAsync(chunk, cancellationToken)) > 0)
            {
                if (buffer.Length + count > MaxBodyBytes) throw new HttpRequestException("Lookup response too large.");
                buffer.Write(chunk, 0, count);
            }
            buffer.Position = 0;
            using var reader = new StreamReader(buffer);
            return Parse(await reader.ReadToEndAsync(cancellationToken));
        }
        throw new HttpRequestException("Too many lookup redirects.");
    }

    private static string? Ipa(IElement dictionary, string accent) =>
        dictionary.QuerySelectorAll($".dict-top p[title='{accent}'] span")
            .Select(element => Clean(element.TextContent))
            .FirstOrDefault(text => text.StartsWith('/') && text.EndsWith('/')
                && text.Length <= Items.ItemRules.IpaMax && Items.ItemRules.IsIpa(text));

    public static WordReference? Parse(string html)
    {
        using var document = new HtmlParser().ParseDocument(html);
        var dictionary = document.QuerySelector("#dictionary");
        if (dictionary is null)
        {
            if (document.QuerySelector(".note-null") is not null) return null;
            throw new InvalidDataException("Scandict lookup markup changed.");
        }
        var british = Ipa(dictionary, "Anh - Anh");
        var american = Ipa(dictionary, "Anh - Mỹ");
        var meanings = new List<ReferenceMeaning>();
        // Scandict names the word's main part of speech in the title, but lists verb senses first and often takes the short gloss
        // from the verb ("mouse" is a noun, its gloss is "Rình bắt đến cùng..."). Senses of the main part of speech go first.
        var gloss = Clean(dictionary.QuerySelector(".dict-top .meaning")?.TextContent);
        var mainPart = MainPartOfSpeech(dictionary);
        var senses = dictionary.QuerySelectorAll(".gramma > ul > li > span")
            .Select(span => (Part: PartOfSpeech(span), Text: Translation(span.TextContent))).ToList();
        var main = senses.Where(sense => sense.Part == mainPart).ToList();
        var others = senses.Where(sense => sense.Part != mainPart).ToList();
        var glossIsDoubtful = main.Count > 0 && others.Count > 0 && mainPart is not (null or "verb");
        var beforeGloss = glossIsDoubtful ? DefinitionsBeforeDoubtfulGloss : 0;
        foreach (var meaning in main.Take(beforeGloss).Append((Part: glossIsDoubtful || main.Count == 0 ? null : mainPart, Text: gloss)).Concat(main.Skip(beforeGloss)).Concat(others))
            AddMeaning(meaning.Text, Label(meaning.Part));

        var examples = new List<ReferenceExample>();
        foreach (var item in dictionary.QuerySelectorAll(".examples > ul > li, .gramma .list-dict > li"))
        {
            var translation = item.QuerySelector(":scope > span");
            var translated = translation is null ? null : Translation(translation.TextContent);
            translation?.Remove();
            var text = Clean(item.TextContent).TrimEnd(' ', '-');
            if (text.Length is 0 or > Items.ItemRules.ExampleTextMax
                || translated?.Length > Items.ItemRules.ExampleTranslationMax
                || examples.Any(example => string.Equals(example.Text, text, StringComparison.OrdinalIgnoreCase))) continue;
            examples.Add(new ReferenceExample(text, string.IsNullOrEmpty(translated) ? null : translated));
            if (examples.Count == SuggestionService.MaxExamples) break;
        }
        return new WordReference(british, meanings) { AmericanIpa = american, Examples = examples };

        void AddMeaning(string text, string? part)
        {
            if (text.Length is > 0 and <= Items.ItemRules.MeaningMax
                && meanings.Count(meaning => meaning.PartOfSpeech == part) < SuggestionService.MaxMeanings
                && !meanings.Any(meaning => meaning.PartOfSpeech == part && string.Equals(meaning.Text, text, StringComparison.OrdinalIgnoreCase)))
                meanings.Add(new ReferenceMeaning(text, part));
        }
    }

    /// <summary>The "Loại từ" of the form for Scandict's English heading; null when there is no match.</summary>
    private static string? Label(string? part) => part switch
    {
        "noun" => "Danh từ",
        "verb" => "Động từ",
        "adjective" => "Tính từ",
        "adverb" => "Trạng từ",
        "preposition" => "Giới từ",
        "conjunction" => "Liên từ",
        "interjection" or "exclamation" => "Thán từ",
        _ => null,
    };

    /// <summary>"( Noun - Danh từ )" in the page title gives "noun"; null when the title does not say.</summary>
    private static string? MainPartOfSpeech(IElement dictionary) =>
        dictionary.QuerySelectorAll(".dict-top h1 > span").Select(span => TitlePart().Match(span.TextContent))
            .FirstOrDefault(match => match.Success)?.Groups[1].Value.ToLowerInvariant();

    /// <summary>The heading just above the list a sense belongs to, e.g. "noun".</summary>
    private static string? PartOfSpeech(IElement sense) =>
        sense.Closest(".gramma > ul")?.PreviousElementSibling?.QuerySelector(".title-gramma") is { } heading
            ? Clean(heading.TextContent).ToLowerInvariant() : null;

    private static string Translation(string text)
    {
        var clean = Clean(text);
        return clean.StartsWith('(') && clean.EndsWith(')') ? clean[1..^1].Trim() : clean;
    }

    private static string Clean(string? text) => Whitespace().Replace(text ?? string.Empty, " ").Trim();

    [GeneratedRegex(@"^\s*\(\s*([A-Za-z]+)\s*-")]
    private static partial Regex TitlePart();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Whitespace();
}
