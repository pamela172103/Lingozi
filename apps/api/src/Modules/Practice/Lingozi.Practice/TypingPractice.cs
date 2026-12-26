using Lingozi.Mongo;
using System.Globalization;
using Lingozi.Library.Collections;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Lingozi.Practice;

public static class PracticeModule
{
    public static IServiceCollection AddPracticeModule(this IServiceCollection services, string? connectionString)
    {
        if (connectionString is not null)
        {
            services.AddDbContext<PracticeDbContext>(options =>
                options.UseSqlServer(connectionString, sql =>
                {
                    sql.MigrationsHistoryTable("__EFMigrationsHistory", PracticeDbContext.Schema);
                    sql.EnableRetryOnFailure(maxRetryCount: 3);
                }));
            services.AddScoped<IPracticeStore, SqlPracticeStore>();
        }
        else
        {
            services.AddScoped<MongoPracticeStore>();
            services.AddScoped<IPracticeStore>(sp => sp.GetRequiredService<MongoPracticeStore>());
            services.AddScoped<IAccountData>(sp => sp.GetRequiredService<MongoPracticeStore>());
        }
        return services.AddScoped(sp => new TypingPractice(sp.GetRequiredService<IPracticeStore>(), sp.GetRequiredService<IWordCollections>(), sp.GetRequiredService<TimeProvider>()));
    }

    public static Task InitializeMongoPracticeAsync(IServiceProvider services, CancellationToken ct) =>
        services.GetRequiredService<MongoPracticeStore>().InitializeAsync(ct);
}

public sealed record PracticeQuestion(Guid Id, int Number, string Meaning, string? PartOfSpeech, bool HasExample);
public sealed record PracticeResult(Guid Id, int Number, string Meaning, string Expected, string Submitted, bool Correct);
public sealed record PracticeView(Guid Id, int Total, int Correct, PracticeQuestion? Question, IReadOnlyList<PracticeResult> Results, Guid? CollectionId, string Order);
public sealed record PracticeClue(string? Hint, string? Example);

public sealed class TypingPractice
{
    private readonly IPracticeStore _store;
    private readonly IWordCollections _collections;
    private readonly TimeProvider _clock;

    internal TypingPractice(IPracticeStore store, IWordCollections collections, TimeProvider clock)
    {
        _store = store;
        _collections = collections;
        _clock = clock;
    }

    public async Task<PracticeView?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var session = await _store.LoadAsync(userId, id, forUpdate: false, ct);
        return session is null ? null : View(session);
    }

    public async Task<PracticeView?> StartAsync(Guid userId, Guid id, int count, Guid? collectionId, bool ordered, CancellationToken ct)
    {
        var existing = await GetAsync(userId, id, ct);
        if (existing is not null)
        {
            return existing;
        }

        var words = await _collections.PracticeWordsAsync(userId, collectionId, count, ordered, ct);
        if (words.Count == 0)
        {
            return null;
        }

        var session = new PracticeSession
        {
            Id = id,
            UserId = userId,
            SourceType = collectionId.HasValue ? (byte)2 : (byte)1,
            SourceId = collectionId,
            IsOrdered = ordered,
            ItemCount = (short)words.Count,
            StartedAt = _clock.GetUtcNow().UtcDateTime,
            Attempts = words.Select((word, index) => new PracticeAttempt
            {
                Id = Guid.NewGuid(),
                ItemId = word.Id,
                Position = (short)(index + 1),
                ExpectedAnswerSnapshot = word.Term,
                PromptSnapshot = word.Meaning,
                PartOfSpeech = word.PartOfSpeech,
                Example = SafeExample(word.Term, word.Example?.Text, word.Example?.Translation),
            }).ToList(),
        };

        return await _store.InsertAsync(session, ct) ? View(session) : await GetAsync(userId, id, ct);

    }

    public async Task<PracticeClue?> ClueAsync(Guid userId, Guid sessionId, Guid questionId, int letters, CancellationToken ct)
    {
        var session = await _store.LoadAsync(userId, sessionId, forUpdate: false, ct);
        var question = session is null ? null : Current(session);
        if (question is null || question.Id != questionId)
        {
            return null;
        }

        var term = question.ExpectedAnswerSnapshot;
        var text = new StringInfo(term);
        var visible = Math.Min(letters, text.LengthInTextElements - 1);
        var hint = visible > 0 ? text.SubstringByTextElements(0, visible) + "…" : null;
        return new PracticeClue(hint, question.Example);
    }

    public async Task<PracticeView?> AnswerAsync(Guid userId, Guid sessionId, Guid questionId, string answer, CancellationToken ct)
    {
        var session = await _store.LoadAsync(userId, sessionId, forUpdate: true, ct);
        var attempt = session?.Attempts.Find(a => a.Id == questionId);
        if (session is null || attempt is null)
        {
            return null;
        }

        if (attempt.AnsweredAt is not null)
        {
            return View(session);
        }

        if (Current(session)?.Id != attempt.Id)
        {
            return null;
        }

        // Q-08: keep punctuation, inflection and interior spacing. Only trim and ignore case.
        attempt.SubmittedAnswer = answer.Trim();
        attempt.IsCorrect = string.Equals(attempt.SubmittedAnswer, attempt.ExpectedAnswerSnapshot.Trim(), StringComparison.OrdinalIgnoreCase);
        attempt.AnsweredAt = _clock.GetUtcNow().UtcDateTime;
        if (attempt.IsCorrect == true)
        {
            session.CorrectCount++;
        }

        if (attempt.Position == session.ItemCount)
        {
            session.Status = 1;
            session.CompletedAt = attempt.AnsweredAt;
        }

        return await _store.SaveAsync(session, ct) ? View(session) : await GetAsync(userId, sessionId, ct);

    }

    private static string? SafeExample(string term, string? text, string? translation)
    {
        if (text?.Contains(term, StringComparison.OrdinalIgnoreCase) == true)
        {
            return text.Replace(term, "…", StringComparison.OrdinalIgnoreCase);
        }

        return translation?.Replace(term, "…", StringComparison.OrdinalIgnoreCase);
    }

    private static PracticeAttempt? Current(PracticeSession session) =>
        session.Attempts.Where(a => a.AnsweredAt is null).MinBy(a => a.Position);

    private static PracticeView View(PracticeSession session)
    {
        var current = Current(session);
        var question = current is null ? null :
            new PracticeQuestion(current.Id, current.Position, current.PromptSnapshot, current.PartOfSpeech, current.Example is not null);
        var results = session.Attempts.Where(a => a.IsCorrect.HasValue).OrderBy(a => a.Position)
            .Select(a => new PracticeResult(a.Id, a.Position, a.PromptSnapshot, a.ExpectedAnswerSnapshot, a.SubmittedAnswer!, a.IsCorrect == true))
            .ToArray();
        return new PracticeView(session.Id, session.ItemCount, session.CorrectCount, question, results, session.SourceId,
            session.IsOrdered ? "ordered" : "random");
    }
}
