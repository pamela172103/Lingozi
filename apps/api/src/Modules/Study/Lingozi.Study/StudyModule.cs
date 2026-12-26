using Lingozi.Mongo;
using Microsoft.Extensions.DependencyInjection;

namespace Lingozi.Study;

public static class StudyModule
{
    public static IServiceCollection AddStudyModule(this IServiceCollection services) => services.AddScoped<StudyStore>()
        .AddScoped<IAccountData>(sp => sp.GetRequiredService<StudyStore>());

    public static Task InitializeMongoStudyAsync(IServiceProvider services, CancellationToken ct) =>
        services.GetRequiredService<StudyStore>().InitializeAsync(ct);
}
