using FplHorizon.Application.Sync;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace FplHorizon.Infrastructure.Jobs;

public sealed class FplCatalogSyncWorker : BackgroundService
{
    private static readonly TimeSpan SyncInterval = TimeSpan.FromHours(6);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<FplCatalogSyncWorker> _logger;

    public FplCatalogSyncWorker(IServiceScopeFactory scopeFactory, ILogger<FplCatalogSyncWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await RunSyncSafelyAsync(stoppingToken);

        using var timer = new PeriodicTimer(SyncInterval);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RunSyncSafelyAsync(stoppingToken);
        }
    }

    private async Task RunSyncSafelyAsync(CancellationToken cancellationToken)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var sender = scope.ServiceProvider.GetRequiredService<ISender>();
            var result = await sender.Send(new SyncFplCatalogCommand(), cancellationToken);

            _logger.LogInformation(
                "Synced FPL catalog at {SyncedAtUtc}: {Teams} teams, {Gameweeks} GWs, {Players} players, {Fixtures} fixtures.",
                result.SyncedAtUtc,
                result.TeamsSynced,
                result.GameweeksSynced,
                result.PlayersSynced,
                result.FixturesSynced);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            // Normal shutdown
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "FPL catalog sync failed; will retry on next schedule.");
        }
    }
}