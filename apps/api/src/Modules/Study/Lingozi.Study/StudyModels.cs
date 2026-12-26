using System.Text.Json;

namespace Lingozi.Study;

/// <summary>A word set as the web app holds it. Ids are made by the browser and are only unique within one account.</summary>
public sealed record StudySet(string Id, string Name, string? Folder, string? Color, string? Topic, long Created);

/// <summary>A word and how well it is remembered. <c>Lv</c> 0–5, <c>Due</c> and the other times in Unix milliseconds.</summary>
[System.Diagnostics.CodeAnalysis.SuppressMessage("Naming", "CA1711", Justification = "Ex is the field name the web app uses for the example sentence.")]
public sealed record StudyWord(
    string Id, string Set, string En, string Vi, string? Ipa, string? Pos, string? Ex, string? ExVi, string? Note, string? Pic,
    int Lv, long Due, int Ok, int Bad, long Created, long Last);

/// <summary>Everything the web app needs to start. <c>Profile</c> is null until the browser saves for the first time.</summary>
public sealed record StudySnapshot(
    Guid Account, string? Email, long Version, JsonElement? Profile, IReadOnlyList<StudySet> Sets, IReadOnlyList<StudyWord> Words);

/// <summary>What changed since <c>BaseVersion</c>. <c>RequestId</c> makes a repeated request safe; <c>Account</c> stops a page opened under another account.</summary>
public sealed record StudyChanges(
    Guid RequestId, Guid Account, long BaseVersion, JsonElement? Profile,
    IReadOnlyList<StudySet>? Sets, IReadOnlyList<StudyWord>? Words,
    IReadOnlyList<string>? RemovedSets, IReadOnlyList<string>? RemovedWords);

public enum StudyWriteOutcome { Saved, Stale, Invalid, LimitReached }

public sealed record StudyWrite(StudyWriteOutcome Outcome, long Version = 0);
