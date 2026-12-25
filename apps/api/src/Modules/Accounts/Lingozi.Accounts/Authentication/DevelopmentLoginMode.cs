using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Lingozi.Accounts.Authentication;

/// <summary>
/// Sign-in with any 6 digits and no email: the local-development mode, or the explicit demo switch
/// (<see cref="AuthOptions.AllowAnyCodeForDemo"/>) for a deployed demo without email delivery.
/// </summary>
public sealed class DevelopmentLoginMode(IOptions<AuthOptions> options, IHostEnvironment environment)
{
    public bool Enabled => options.Value.AllowAnyCodeForDemo
        || (options.Value.AllowAnyDevelopmentCode && environment.IsDevelopment());
}
