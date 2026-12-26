using System.Globalization;
using MongoDB.Bson;

namespace Lingozi.Study;

/// <summary>What one account did on one day of its own calendar.</summary>
public sealed record StudyDay(long Answers, long Correct);

/// <summary>Counts of one account. <c>Days</c> only has days with an answer, a finished round or an added word.</summary>
public sealed record StudySummary(string Name, IReadOnlyDictionary<DateOnly, StudyDay> Days, int Sets, int Words, int Learned);

/// <summary>Reads the day counters of a profile. The browser writes them, so nothing about their shape is taken for granted.</summary>
internal static class StudyDays
{
    private const long CountMax = 100_000;

    public static string Name(BsonDocument? profile)
    {
        var name = profile is not null && profile.TryGetValue("name", out var value) && value.IsString ? value.AsString.Trim() : "";
        return name.Length <= StudyRules.NameMax ? name : name[..StudyRules.NameMax];
    }

    public static Dictionary<DateOnly, StudyDay> Read(BsonDocument? profile)
    {
        var days = new Dictionary<DateOnly, StudyDay>();
        if (profile is null || !profile.TryGetValue("days", out var value) || value is not BsonDocument stored) return days;
        foreach (var element in stored)
        {
            if (element.Value is not BsonDocument day
                || !DateOnly.TryParseExact(element.Name, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)) continue;
            var answers = Count(day, "n");
            if (answers + Count(day, "s") + Count(day, "add") > 0) days[date] = new(answers, Math.Min(answers, Count(day, "ok")));
        }

        return days;
    }

    private static long Count(BsonDocument day, string name) => day.TryGetValue(name, out var value) ? value switch
    {
        BsonInt64 n => Math.Clamp(n.Value, 0, CountMax),
        BsonInt32 n => Math.Clamp(n.Value, 0, CountMax),
        BsonDouble { Value: > 0 } n => (long)Math.Min(n.Value, CountMax),
        _ => 0,
    } : 0;
}
