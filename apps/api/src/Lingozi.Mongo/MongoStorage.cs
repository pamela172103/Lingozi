using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Serializers;
using MongoDB.Driver;

namespace Lingozi.Mongo;

public sealed class MongoStorage : IDisposable
{
    private readonly MongoClient _client;
    public IMongoDatabase Database { get; }

    static MongoStorage() => BsonSerializer.RegisterSerializer(new GuidSerializer(GuidRepresentation.Standard));

    public MongoStorage(string connectionString, string database)
    {
        var settings = MongoClientSettings.FromConnectionString(connectionString);
        settings.ServerSelectionTimeout = TimeSpan.FromSeconds(10);
        _client = new MongoClient(settings);
        Database = _client.GetDatabase(database);
    }

    // Updating a guard document inside the transaction serializes writes that validate a shared invariant.
    // The driver retries transactions aborted by write conflicts, including across API instances.
    public async Task<T> WriteAsync<T>(string key, Func<IClientSessionHandle, CancellationToken, Task<T>> write, CancellationToken ct)
    {
        var guards = Database.GetCollection<BsonDocument>("writeGuards");
        var filter = Builders<BsonDocument>.Filter.Eq("_id", key);
        try
        {
            await guards.UpdateOneAsync(filter, Builders<BsonDocument>.Update.SetOnInsert("revision", 0),
                new UpdateOptions { IsUpsert = true }, ct);
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            // Another request initialized the same guard.
        }
        using var session = await _client.StartSessionAsync(cancellationToken: ct);
        return await session.WithTransactionAsync(async (transaction, token) =>
        {
            await guards.UpdateOneAsync(transaction, filter, Builders<BsonDocument>.Update.Inc("revision", 1), cancellationToken: token);
            return await write(transaction, token);
        }, new TransactionOptions(writeConcern: WriteConcern.WMajority), ct);
    }

    public void Dispose() => _client.Dispose();
}
