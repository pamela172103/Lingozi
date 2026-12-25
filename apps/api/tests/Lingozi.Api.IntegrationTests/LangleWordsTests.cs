using Lingozi.Library.Items;
using Lingozi.Library.Suggestions;

namespace Lingozi.Api.IntegrationTests;

/// <summary>US-LIB-09 AC-08 (TC-LIB-057): the short meanings shipped with the API.</summary>
public sealed class LangleWordsTests
{
    private static readonly LangleWords Dictionary = new();

    [Theory]
    [InlineData("mouse", "chuột", "Danh từ")]
    [InlineData("water", "nước", "Danh từ")]
    [InlineData("water", "tưới", "Động từ")]
    [InlineData("give up", "bỏ cuộc", "Động từ")]
    [InlineData("vietnam", "Việt Nam", "Danh từ")]
    [InlineData("i", "tôi, tớ, ta", "Khác")]
    public void KnowsShortMeaningsWithTheirPartOfSpeech(string term, string text, string partOfSpeech) =>
        Assert.Contains(new ReferenceMeaning(text, partOfSpeech), Dictionary.Lookup(term));

    [Fact]
    public void CapitalWordsAddToOrdinaryWordsButAbbreviationsDoNot()
    {
        Assert.Contains(Dictionary.Lookup("march"), m => m.Text.Contains("tháng", StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(Dictionary.Lookup("us"), m => m.Text == "HK");
    }

    [Fact]
    public void UnknownWordHasNoMeaningAndEveryLabelIsAllowedInTheForm()
    {
        Assert.Empty(Dictionary.Lookup("zzzqqq"));
        foreach (var term in (string[])["a", "book", "light", "although", "monday", "beautiful", "quickly"])
        {
            Assert.NotEmpty(Dictionary.Lookup(term));
            Assert.All(Dictionary.Lookup(term), m => Assert.Contains(m.PartOfSpeech, ItemRules.PartsOfSpeech));
        }
    }
}
