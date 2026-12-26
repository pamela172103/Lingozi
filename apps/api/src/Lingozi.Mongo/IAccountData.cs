namespace Lingozi.Mongo;

/// <summary>Implemented by every module that stores data of an account, so deleting an account leaves nothing behind.</summary>
public interface IAccountData
{
    /// <summary>Removes everything the module holds for the account. May run again after a failure.</summary>
    Task DeleteAccountDataAsync(Guid userId, CancellationToken ct);
}
