using FplHorizon.Application.Common;
using MediatR;

namespace FplHorizon.Application.Sync;

public sealed record SyncFplCatalogCommand : IRequest<SyncFplCatalogResult>;

public sealed record SyncFplCatalogResult(
    int TeamsSynced,
    int GameweeksSynced,
    int PlayersSynced,
    int FixturesSynced,
    DateTimeOffset SyncedAtUtc);

public sealed class SyncFplCatalogCommandHandler : IRequestHandler<SyncFplCatalogCommand, SyncFplCatalogResult>
{
    private readonly IFplExternalClient _fplClient;
    private readonly IFplCatalogRepository _repository;

    public SyncFplCatalogCommandHandler(IFplExternalClient fplClient, IFplCatalogRepository repository)
    {
        _fplClient = fplClient;
        _repository = repository;
    }

    public async Task<SyncFplCatalogResult> Handle(SyncFplCatalogCommand request, CancellationToken cancellationToken)
    {
        var catalogTask = _fplClient.GetStaticCatalogAsync(cancellationToken);
        var fixturesTask = _fplClient.GetFixturesAsync(cancellationToken);

        await Task.WhenAll(catalogTask, fixturesTask);

        var catalog = await catalogTask;
        var fixtures = await fixturesTask;

        await _repository.UpsertCatalogAsync(
            catalog.Teams,
            catalog.Gameweeks,
            catalog.Players,
            fixtures,
            cancellationToken);

        return new SyncFplCatalogResult(
            catalog.Teams.Count,
            catalog.Gameweeks.Count,
            catalog.Players.Count,
            fixtures.Count,
            DateTimeOffset.UtcNow);
    }
}