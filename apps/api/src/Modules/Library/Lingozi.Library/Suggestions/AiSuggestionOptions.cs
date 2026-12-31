using System.ComponentModel.DataAnnotations;

namespace Lingozi.Library.Suggestions;

/// <summary>Word entries written by Claude (ADR 0011). Off until <see cref="ApiKey"/> is set.</summary>
public sealed class AiSuggestionOptions
{
    public const string SectionName = "AiSuggestions";

    /// <summary>For the whole answer, retries included.</summary>
    public static readonly TimeSpan Timeout = TimeSpan.FromSeconds(20);

    /// <summary>Secret of the host, never in a file of this repository.</summary>
    public string? ApiKey { get; set; }

    [Required]
    public string Model { get; set; } = "claude-opus-5-6";

    /// <summary>New words one account may ask for in a UTC day. Words answered from memory are free.</summary>
    [Range(0, 100_000)]
    public int PerUserPerDay { get; set; } = 100;

    /// <summary>New words all accounts together may ask for in a UTC day, so a leak or a script cannot run up the bill.</summary>
    [Range(0, 1_000_000)]
    public int PerDay { get; set; } = 1000;
}
