using FplHorizon.Application.Common;
using FplHorizon.Application.Squads.Plans;
using FplHorizon.Infrastructure.Caching;
using FplHorizon.Infrastructure.FplApi;
using FplHorizon.Infrastructure.Jobs;
using FplHorizon.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FplHorizon.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is missing.");

        services.AddDbContext<FplDbContext>(options =>
            options.UseNpgsql(connectionString));

        services.AddScoped<IFplCatalogRepository, FplCatalogRepository>();

        services.Configure<FplApiOptions>(configuration.GetSection(FplApiOptions.SectionName));
        services.AddHttpClient<IFplExternalClient, FplExternalClient>();

        services.AddMemoryCache();
        services.AddScoped<IManagerProjectionCache, MemoryManagerProjectionCache>();

        services.AddHostedService<FplCatalogSyncWorker>();

        services.AddSingleton<ISquadPlanRepository, InMemorySquadPlanRepository>();


        return services;
    }
}