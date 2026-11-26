using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Lingozi.Accounts.Authentication;

/// <summary>Explicit local-development sign-in; never enabled outside the Development environment.</summary>
public sealed class DevelopmentLoginMode(IOptions<AuthOptions> options, IHostEnvironment environment)
{
    public bool Enabled => options.Value.AllowAnyDevelopmentCode && environment.IsDevelopment();
}
