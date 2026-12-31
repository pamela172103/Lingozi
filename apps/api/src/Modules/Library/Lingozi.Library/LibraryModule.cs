using Lingozi.Mongo;
using Lingozi.Library.Collections;
using Lingozi.Library.Items;
using Lingozi.Library.Persistence;
using Lingozi.Library.Suggestions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Lingozi.Library;

public static class LibraryModule
{
    /// <summary>Registers the Library module (schema <c>library</c>) and the word source chosen by <c>Pronunciation:Provider</c>.</summary>
    public static IServiceCollection AddLibraryModule(this IServiceCollection services, string? connectionString, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        if (connectionString is not null)
        {
            services.AddDbContext<LibraryDbContext>(options => options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsHistoryTable("__EFMigrationsHistory", LibraryDbContext.Schema);
                sql.EnableRetryOnFailure(maxRetryCount: 3);
            }));
            services.AddScoped<IKnowledgeItems, KnowledgeItemService>();
            services.AddScoped<IWordCollections, CollectionService>();
        }
        else
        {
            services.AddScoped<MongoLibrary>();
            services.AddScoped<IKnowledgeItems>(sp => sp.GetRequiredService<MongoLibrary>());
            services.AddScoped<IWordCollections>(sp => sp.GetRequiredService<MongoLibrary>());
            services.AddScoped<IWordExport>(sp => sp.GetRequiredService<MongoLibrary>());
            services.AddScoped<IAccountData>(sp => sp.GetRequiredService<MongoLibrary>());
        }

        services.AddOptions<PronunciationOptions>()
            .Bind(configuration.GetSection(PronunciationOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddHttpClient<DictionaryApiProvider>((sp, client) =>
        {
            client.BaseAddress = new Uri(sp.GetRequiredService<IOptions<PronunciationOptions>>().Value.DictionaryApiBaseUrl);
            client.Timeout = PronunciationOptions.Timeout;
        });
        services.AddHttpClient<ScandictProvider>(client => client.Timeout = PronunciationOptions.Timeout)
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
        services.AddScoped<IWordReferenceProvider>(sp =>
            sp.GetRequiredService<IOptions<PronunciationOptions>>().Value.Provider switch
            {
                "dictionaryapi" => sp.GetRequiredService<DictionaryApiProvider>(),
                "scandict" => sp.GetRequiredService<ScandictProvider>(),
                _ => new NoWordReferenceProvider(),
            });

        services.AddSingleton<WordReferenceCache>();
        services.AddSingleton<LangleWords>();
        services.AddHostedService<LangleWarmUp>();
        services.AddScoped<SuggestionService>();

        services.AddOptions<AiSuggestionOptions>()
            .Bind(configuration.GetSection(AiSuggestionOptions.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddSingleton<IAiWordProvider, ClaudeWordProvider>();
        services.AddSingleton<AiSuggestionService>();
        return services;
    }

    public static Task InitializeMongoLibraryAsync(IServiceProvider services, CancellationToken ct) =>
        services.GetRequiredService<MongoLibrary>().InitializeAsync(ct);
}
