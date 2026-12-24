using System.Net;
using Lingozi.Practice;

namespace Lingozi.Api.IntegrationTests;

[Collection(SqlServerApiFactory.CollectionName)]
public sealed class TypingPracticeTests(SqlServerApiFactory factory)
{
    private const string Route = "/api/practice/typing";

    [Fact]
    public async Task OrderedRoundUsesAlphabeticalCollectionOrderBeforeApplyingTheCount()
    {
        using var learner = await SignedInClient.CreateAsync(factory);
        var collectionId = Guid.NewGuid();
        using var collection = await learner.SendAsync(HttpMethod.Post, "/api/library/collections", new { id = collectionId, name = "Nature" });
        Assert.Equal(HttpStatusCode.NoContent, collection.StatusCode);
        foreach (var term in new[] { "zebra", "elephant", "bear" })
        {
            var word = LibraryTestExtensions.Word(term, $"meaning of {term}");
            word["collectionId"] = collectionId;
            using var created = await learner.PostItemAsync(word);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        }
        using var outside = await learner.PostItemAsync(LibraryTestExtensions.Word("ant", "con kiến"));
        Assert.Equal(HttpStatusCode.Created, outside.StatusCode);

        var id = Guid.NewGuid();
        using var started = await learner.SendAsync(HttpMethod.Post, Route, new { id, count = 2, collectionId, order = "ordered" });
        Assert.Equal(HttpStatusCode.OK, started.StatusCode);
        var round = (await started.JsonAsync()).DeserializePractice();
        Assert.Equal("ordered", round.Order);
        Assert.Equal(2, round.Total);
        Assert.Equal("meaning of bear", round.Question!.Meaning);

        using var reloaded = await learner.SendAsync(HttpMethod.Get, $"{Route}/{id}", null);
        Assert.Equal("ordered", (await reloaded.JsonAsync()).DeserializePractice().Order);
        using var answered = await learner.SendAsync(HttpMethod.Post, $"{Route}/{id}/questions/{round.Question.Id}", new { answer = "bear" });
        Assert.Equal("meaning of elephant", (await answered.JsonAsync()).DeserializePractice().Question!.Meaning);
        using var unsupported = await learner.SendAsync(HttpMethod.Post, Route, new { id = Guid.NewGuid(), count = 2, collectionId, order = "unknown" });
        Assert.Equal(HttpStatusCode.BadRequest, unsupported.StatusCode);
    }

    [Fact]
    public async Task GradesTheSnapshotOnceWithoutRevealingTheAnswerBeforeSubmission()
    {
        using var learner = await SignedInClient.CreateAsync(factory);
        var word = LibraryTestExtensions.Word("Give up!", "từ bỏ");
        word["examples"] = new[] { new { text = "Do not give up!", translation = "Đừng từ bỏ!" } };
        using var created = await learner.PostItemAsync(word);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var itemId = (await created.JsonAsync()).GetProperty("id").GetGuid();

        var id = Guid.NewGuid();
        using var started = await learner.SendAsync(HttpMethod.Post, Route, new { id, count = 10 });
        Assert.Equal(HttpStatusCode.OK, started.StatusCode);
        Assert.DoesNotContain("Give up!", await started.Content.ReadAsStringAsync(TestContext.Current.CancellationToken), StringComparison.OrdinalIgnoreCase);
        var round = (await started.JsonAsync()).DeserializePractice();
        Assert.Equal("random", round.Order);
        Assert.Equal(1, round.Total);
        Assert.Equal("từ bỏ", round.Question!.Meaning);

        var path = $"{Route}/{id}/questions/{round.Question.Id}";
        using var clue = await learner.SendAsync(HttpMethod.Get, path + "/clue?letters=2", null);
        var clueBody = await clue.JsonAsync();
        Assert.Equal("Gi…", clueBody.GetProperty("hint").GetString());
        Assert.Equal("Do not …", clueBody.GetProperty("example").GetString());

        using var removed = await learner.SendAsync(HttpMethod.Delete, $"/api/library/items/{itemId}", null);
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);

        using var graded = await learner.SendAsync(HttpMethod.Post, path, new { answer = "  GIVE UP!  " });
        Assert.Equal(HttpStatusCode.OK, graded.StatusCode);
        var result = (await graded.JsonAsync()).DeserializePractice();
        Assert.Null(result.Question);
        Assert.Equal(1, result.Correct);
        Assert.Equal("Give up!", Assert.Single(result.Results).Expected);

        using var duplicate = await learner.SendAsync(HttpMethod.Post, path, new { answer = "other" });
        var retried = (await duplicate.JsonAsync()).DeserializePractice();
        Assert.Equal("GIVE UP!", Assert.Single(retried.Results).Submitted);
        using var resumed = await learner.SendAsync(HttpMethod.Get, $"{Route}/{id}", null);
        Assert.Equal(1, (await resumed.JsonAsync()).DeserializePractice().Correct);
        Assert.Equal("no-store", resumed.Headers.CacheControl?.ToString());
    }

    [Fact]
    public async Task IgnoresGrammarAndProtectsSessionAndWriteEndpoints()
    {
        using var learner = await SignedInClient.CreateAsync(factory);
        using var stranger = await SignedInClient.CreateAsync(factory);
        using var anonymous = await SignedInClient.AnonymousAsync(factory);
        var id = Guid.NewGuid();
        var start = new { id, count = 5 };
        using var grammar = await learner.PostItemAsync(LibraryTestExtensions.Grammar());
        Assert.Equal(HttpStatusCode.Created, grammar.StatusCode);

        using var empty = await learner.SendAsync(HttpMethod.Post, Route, start);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, empty.StatusCode);
        using var notSignedIn = await anonymous.SendAsync(HttpMethod.Post, Route, start);
        Assert.Equal(HttpStatusCode.Unauthorized, notSignedIn.StatusCode);
        using var noToken = await learner.SendAsync(HttpMethod.Post, Route, start, withToken: false);
        Assert.Equal(HttpStatusCode.BadRequest, noToken.StatusCode);

        using var word = await learner.PostItemAsync(LibraryTestExtensions.Word("well-known", "nổi tiếng"));
        Assert.Equal(HttpStatusCode.Created, word.StatusCode);
        using var started = await learner.SendAsync(HttpMethod.Post, Route, start);
        var question = (await started.JsonAsync()).DeserializePractice().Question!;
        using var restarted = await learner.SendAsync(HttpMethod.Post, Route, start);
        Assert.Equal(question.Id, (await restarted.JsonAsync()).DeserializePractice().Question!.Id);

        var path = $"{Route}/{id}/questions/{question.Id}";
        var guess = new { answer = "well known" };
        using var foreignRead = await stranger.SendAsync(HttpMethod.Get, $"{Route}/{id}", null);
        Assert.Equal(HttpStatusCode.NotFound, foreignRead.StatusCode);
        using var foreignClue = await stranger.SendAsync(HttpMethod.Get, path + "/clue?letters=1", null);
        Assert.Equal(HttpStatusCode.NotFound, foreignClue.StatusCode);
        using var foreignAnswer = await stranger.SendAsync(HttpMethod.Post, path, guess);
        Assert.Equal(HttpStatusCode.NotFound, foreignAnswer.StatusCode);
        using var graded = await learner.SendAsync(HttpMethod.Post, path, guess);
        Assert.False(Assert.Single((await graded.JsonAsync()).DeserializePractice().Results).Correct);
    }
}

internal static class TypingTestJson
{
    private static readonly System.Text.Json.JsonSerializerOptions Options = new(System.Text.Json.JsonSerializerDefaults.Web);

    public static PracticeView DeserializePractice(this System.Text.Json.JsonElement json) =>
        System.Text.Json.JsonSerializer.Deserialize<PracticeView>(json, Options)!;
}
