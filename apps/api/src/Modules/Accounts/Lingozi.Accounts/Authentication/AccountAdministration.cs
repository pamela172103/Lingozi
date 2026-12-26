using Lingozi.Accounts.Persistence;

namespace Lingozi.Accounts.Authentication;

public enum AccountChange
{
    Done,
    NotFound,

    /// <summary>Admin accounts can be neither blocked nor deleted, so an admin cannot lock everyone out.</summary>
    IsAdmin,
}

/// <summary>What an admin may do to a learner's account: block, unblock and delete (ADR 0010).</summary>
public sealed class AccountAdministration(IAccountStore store, AdminAccess admins, TimeProvider clock)
{
    /// <summary>A blocked account cannot sign in, and its open sessions end at once. Its data stays.</summary>
    public Task<AccountChange> SetBlockedAsync(Guid userId, bool blocked, CancellationToken cancellationToken) =>
        ChangeAsync(userId, async (user, ct) =>
        {
            if (blocked == user.BlockedAt is not null) return;
            user.BlockedAt = blocked ? clock.GetUtcNow().UtcDateTime : null;
            user.SecurityStamp = Guid.NewGuid().ToString("N");
            await store.SaveUserAsync(user, ct);
        }, cancellationToken);

    /// <summary>Removes the account with its codes and queued mail. The other modules' data has to be removed before.</summary>
    public Task<AccountChange> DeleteAsync(Guid userId, CancellationToken cancellationToken) =>
        ChangeAsync(userId, store.DeleteUserAsync, cancellationToken);

    private async Task<AccountChange> ChangeAsync(Guid userId, Func<User, CancellationToken, Task> change, CancellationToken cancellationToken)
    {
        if (await store.ReadUserAsync(userId, cancellationToken) is not { } known) return AccountChange.NotFound;
        if (admins.IsListed(known.NormalizedEmail)) return AccountChange.IsAdmin;
        return await store.WriteAsync(known.NormalizedEmail, async ct =>
        {
            var user = await store.FindUserAsync(known.NormalizedEmail, ct);
            if (user?.Id != userId) return AccountChange.NotFound;
            await change(user, ct);
            return AccountChange.Done;
        }, cancellationToken);
    }
}
