using Lingozi.Accounts.Authentication;
using Lingozi.Accounts.Persistence;
using Lingozi.Study;

namespace Lingozi.Api.Endpoints;

/// <param name="StudyDays">Days with study among the last 30.</param>
public sealed record LearnerRow(
    Guid Id, string Email, string Name, bool IsAdmin, bool IsBlocked, DateTime CreatedAt, DateOnly? LastStudied, int StudyDays,
    long Answers, long Correct, int Sets, int Words, int Learned);

public sealed record LearnerPage(IReadOnlyList<LearnerRow> Items, int Page, int PageSize, int Total);

public sealed record LearnerDay(DateOnly Date, int NewAccounts, int Active);

public sealed record LearnerOverview(int Total, int New7, int New30, int ActiveToday, int Active7, int Active30, int NeverStudied, IReadOnlyList<LearnerDay> Days);

internal sealed record Learner(LearnerRow Row, DateOnly Joined, IReadOnlyDictionary<DateOnly, StudyDay> Days);

/// <summary>Puts accounts and study counts together. Days are Vietnamese calendar days; study days are the ones the learner's device wrote down.</summary>
internal static class LearnerStats
{
    public const int PageSize = 20;
    private const int Window = 30;
    private static readonly TimeSpan Vietnam = TimeSpan.FromHours(7);

    public static DateOnly Today(TimeProvider clock) => Local(clock.GetUtcNow().UtcDateTime);

    public static List<Learner> Combine(
        IEnumerable<AccountSummary> accounts, IReadOnlyDictionary<Guid, StudySummary> studies, AdminAccess admins, DateOnly today) =>
        [.. accounts.Select(account =>
        {
            var study = studies.GetValueOrDefault(account.Id);
            // A device with a wrong clock may have written days that have not come yet.
            var days = study?.Days.Where(d => d.Key <= today).ToDictionary() ?? [];
            return new Learner(new LearnerRow(
                account.Id, account.Email, study?.Name ?? "", admins.IsListed(account.Email.ToLowerInvariant()), account.IsBlocked, account.CreatedAt,
                days.Count > 0 ? days.Keys.Max() : null, days.Keys.Count(d => d > today.AddDays(-Window)),
                days.Values.Sum(d => d.Answers), days.Values.Sum(d => d.Correct), study?.Sets ?? 0, study?.Words ?? 0, study?.Learned ?? 0),
                Local(account.CreatedAt), days);
        })];

    public static LearnerOverview Overview(IReadOnlyList<Learner> learners, DateOnly today)
    {
        return new(
            learners.Count, JoinedSince(7), JoinedSince(Window), ActiveSince(1), ActiveSince(7), ActiveSince(Window),
            learners.Count(l => l.Days.Count == 0),
            [.. Enumerable.Range(0, Window).Select(i => today.AddDays(i + 1 - Window))
                .Select(day => new LearnerDay(day, learners.Count(l => l.Joined == day), learners.Count(l => l.Days.ContainsKey(day))))]);

        int JoinedSince(int days) => learners.Count(l => l.Joined > today.AddDays(-days));
        int ActiveSince(int days) => learners.Count(l => l.Row.LastStudied > today.AddDays(-days));
    }

    public static LearnerPage Page(IEnumerable<Learner> learners, string? search, string? sort, int page)
    {
        var text = search?.Trim() ?? "";
        var rows = learners.Select(l => l.Row)
            .Where(r => text.Length == 0 || r.Email.Contains(text, StringComparison.OrdinalIgnoreCase) || r.Name.Contains(text, StringComparison.OrdinalIgnoreCase));
        IOrderedEnumerable<LearnerRow> sorted = sort switch
        {
            "created" => rows.OrderByDescending(r => r.CreatedAt),
            "words" => rows.OrderByDescending(r => r.Words),
            "answers" => rows.OrderByDescending(r => r.Answers),
            "blocked" => rows.OrderByDescending(r => r.IsBlocked).ThenByDescending(r => r.LastStudied ?? DateOnly.MinValue),
            "email" => rows.OrderBy(r => r.Email, StringComparer.OrdinalIgnoreCase),
            _ => rows.OrderByDescending(r => r.LastStudied ?? DateOnly.MinValue),
        };
        var all = sorted.ThenByDescending(r => r.CreatedAt).ThenBy(r => r.Email, StringComparer.Ordinal).ToList();
        var shown = Math.Clamp(page, 1, Math.Max(1, (all.Count + PageSize - 1) / PageSize));
        return new(all.Skip((shown - 1) * PageSize).Take(PageSize).ToList(), shown, PageSize, all.Count);
    }

    private static DateOnly Local(DateTime utc) => DateOnly.FromDateTime(utc + Vietnam);
}
