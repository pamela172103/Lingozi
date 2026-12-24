using System.Net;

namespace Lingozi.Api.IntegrationTests;

[Collection(SqlServerApiFactory.CollectionName)]
public sealed class WordCollectionTests(SqlServerApiFactory factory)
{
    private const string Collections = "/api/library/collections";
    private const string Practice = "/api/practice/typing";

    [Fact]
    public async Task BatchValidatesEveryRowBeforeSavingAndCanBeRetried()
    {
        const string endpoint = "/api/library/items/batch";
        using var me = await SignedInClient.CreateAsync(factory);
        using var other = await SignedInClient.CreateAsync(factory);
        var mine = await CreateAsync(me, "Travel");
        var theirs = await CreateAsync(other, "Other travel");
        var collectionId = Guid.Parse(mine[(Collections.Length + 1)..]);
        var items = new[] { LibraryTestExtensions.Word("ticket", "vé"), LibraryTestExtensions.Word("platform", "") };
        var body = new { collectionId, items };

        using var rejected = await me.SendAsync(HttpMethod.Post, endpoint, body);
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        Assert.Equal("required", (await rejected.JsonAsync()).GetProperty("errors").GetProperty("items[1].meaning").GetString());
        using var empty = await me.SendAsync(HttpMethod.Get, "/api/library/items?kind=word", null);
        Assert.Equal(0, (await empty.JsonAsync()).GetProperty("totalCount").GetInt32());

        items[1]["meaning"] = "sân ga";
        using var foreign = await me.SendAsync(HttpMethod.Post, endpoint, new { collectionId = Guid.Parse(theirs[(Collections.Length + 1)..]), items });
        Assert.Equal(HttpStatusCode.BadRequest, foreign.StatusCode);
        using var saved = await me.SendAsync(HttpMethod.Post, endpoint, body);
        using var retry = await me.SendAsync(HttpMethod.Post, endpoint, body);
        Assert.Equal(HttpStatusCode.NoContent, saved.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, retry.StatusCode);
        using var detail = await me.SendAsync(HttpMethod.Get, mine, null);
        Assert.Equal(2, (await detail.JsonAsync()).GetProperty("collection").GetProperty("count").GetInt32());
    }

    [Fact]
    public async Task CreatingVocabularyRequiresAnOwnedCollectionAndSavesTheMembershipOnce()
    {
        using var me = await SignedInClient.CreateAsync(factory);
        using var other = await SignedInClient.CreateAsync(factory);
        var mine = await CreateAsync(me, "My collection");
        var theirs = await CreateAsync(other, "Other collection");
        var body = LibraryTestExtensions.Word();

        using var missing = await me.SendAsync(HttpMethod.Post, "/api/library/items", body);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        Assert.Equal("required", (await missing.JsonAsync()).GetProperty("errors").GetProperty("collectionId").GetString());

        body["collectionId"] = Guid.Parse(theirs[(Collections.Length + 1)..]);
        using var foreign = await me.PostItemAsync(body);
        Assert.Equal(HttpStatusCode.BadRequest, foreign.StatusCode);
        Assert.Equal("invalid", (await foreign.JsonAsync()).GetProperty("errors").GetProperty("collectionId").GetString());
        using var empty = await me.SendAsync(HttpMethod.Get, "/api/library/items?kind=word", null);
        Assert.Equal(0, (await empty.JsonAsync()).GetProperty("totalCount").GetInt32());

        body["collectionId"] = Guid.Parse(mine[(Collections.Length + 1)..]);
        using var created = await me.PostItemAsync(body);
        using var retry = await me.PostItemAsync(body);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        using var detail = await me.SendAsync(HttpMethod.Get, mine, null);
        var member = Assert.Single((await detail.JsonAsync()).GetProperty("members").GetProperty("items").EnumerateArray());
        Assert.Equal((await created.JsonAsync()).GetProperty("id").GetGuid(), member.GetProperty("id").GetGuid());
    }

    [Fact]
    public async Task SameWordCanBeInTwoCollectionsAndDeletingOnePreservesTheWordAndRound()
    {
        using var me = await SignedInClient.CreateAsync(factory);
        using var word = await me.PostItemAsync(LibraryTestExtensions.Word("umbrella", "chiếc ô"));
        using var extra = await me.PostItemAsync(LibraryTestExtensions.Word("train", "tàu hỏa"));
        Assert.Equal(HttpStatusCode.Created, extra.StatusCode);
        var wordId = (await word.JsonAsync()).GetProperty("id").GetGuid();
        var first = await CreateAsync(me, "Everyday");
        var second = await CreateAsync(me, "Travel");

        using var add = await me.SendAsync(HttpMethod.Put, $"{first}/words/{wordId}", null);
        using var again = await me.SendAsync(HttpMethod.Put, $"{first}/words/{wordId}", null);
        using var addToSecond = await me.SendAsync(HttpMethod.Put, $"{second}/words/{wordId}", null);
        Assert.Equal(HttpStatusCode.NoContent, add.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, again.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, addToSecond.StatusCode);
        using var detail = await me.SendAsync(HttpMethod.Get, first, null);
        Assert.Single((await detail.JsonAsync()).GetProperty("members").GetProperty("items").EnumerateArray());

        var collectionId = Guid.Parse(first[(Collections.Length + 1)..]);
        var id = Guid.NewGuid();
        using var start = await me.SendAsync(HttpMethod.Post, Practice, new { id, count = 5, collectionId });
        Assert.Equal(HttpStatusCode.OK, start.StatusCode);
        var round = (await start.JsonAsync()).DeserializePractice();
        Assert.Equal(1, round.Total);
        Assert.Equal(collectionId, round.CollectionId);
        Assert.Equal("chiếc ô", round.Question!.Meaning);

        using var deleted = await me.SendAsync(HttpMethod.Delete, first, null);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        using var original = await me.SendAsync(HttpMethod.Get, $"/api/library/items/{wordId}", null);
        Assert.Equal(HttpStatusCode.OK, original.StatusCode);
        using var secondDetail = await me.SendAsync(HttpMethod.Get, second, null);
        Assert.Equal(1, (await secondDetail.JsonAsync()).GetProperty("collection").GetProperty("count").GetInt32());
        using var resume = await me.SendAsync(HttpMethod.Get, $"{Practice}/{id}", null);
        Assert.Equal(round.Question.Id, (await resume.JsonAsync()).DeserializePractice().Question!.Id);

        using var remove = await me.SendAsync(HttpMethod.Delete, $"{second}/words/{wordId}", null);
        Assert.Equal(HttpStatusCode.NoContent, remove.StatusCode);
        using var afterRemove = await me.SendAsync(HttpMethod.Get, $"/api/library/items/{wordId}", null);
        Assert.Equal(HttpStatusCode.OK, afterRemove.StatusCode);
    }

    [Fact]
    public async Task RestrictsOwnershipAndRejectsDuplicateNamesAndStaleUpdates()
    {
        using var me = await SignedInClient.CreateAsync(factory);
        using var other = await SignedInClient.CreateAsync(factory);
        var path = await CreateAsync(me, "  Study plan  ");
        var id = Guid.Parse(path[(Collections.Length + 1)..]);
        using var detail = await me.SendAsync(HttpMethod.Get, path, null);
        var version = (await detail.JsonAsync()).GetProperty("collection").GetProperty("version").GetString();
        using var duplicate = await me.SendAsync(HttpMethod.Post, Collections, new { id = Guid.NewGuid(), name = "study   PLAN" });
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        using var renamed = await me.SendAsync(HttpMethod.Put, path, new { name = "Updated", version });
        Assert.Equal(HttpStatusCode.NoContent, renamed.StatusCode);
        using var stale = await me.SendAsync(HttpMethod.Put, path, new { name = "Stale", version });
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);

        using var foreign = await other.SendAsync(HttpMethod.Get, path, null);
        Assert.Equal(HttpStatusCode.NotFound, foreign.StatusCode);
        using var foreignPractice = await other.SendAsync(HttpMethod.Post, Practice, new { id = Guid.NewGuid(), count = 5, collectionId = id });
        Assert.Equal(HttpStatusCode.NotFound, foreignPractice.StatusCode);
        using var theirWord = await other.PostItemAsync(LibraryTestExtensions.Word());
        var theirWordId = (await theirWord.JsonAsync()).GetProperty("id").GetGuid();
        using var addForeign = await me.SendAsync(HttpMethod.Put, $"{path}/words/{theirWordId}", null);
        Assert.Equal(HttpStatusCode.NotFound, addForeign.StatusCode);
        using var missingToken = await me.SendAsync(HttpMethod.Delete, path, null, withToken: false);
        Assert.Equal(HttpStatusCode.BadRequest, missingToken.StatusCode);
    }

    private static async Task<string> CreateAsync(SignedInClient client, string name)
    {
        var id = Guid.NewGuid();
        using var created = await client.SendAsync(HttpMethod.Post, Collections, new { id, name });
        Assert.Equal(HttpStatusCode.NoContent, created.StatusCode);
        return $"{Collections}/{id}";
    }
}
