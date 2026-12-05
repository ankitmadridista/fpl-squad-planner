using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Teams;

namespace FplHorizon.Application.Common;

public interface IFplCatalogRepository
{
    Task UpsertCatalogAsync(
        IReadOnlyCollection<Team> teams,
        IReadOnlyCollection<Gameweek> gameweeks,
        IReadOnlyCollection<Player> players,
        IReadOnlyCollection<Fixture> fixtures,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Team>> GetTeamsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Gameweek>> GetGameweeksAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Player>> GetPlayersAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Fixture>> GetFixturesForGameweeksAsync(
        IReadOnlyCollection<int> gameweekIds,
        CancellationToken cancellationToken = default);
}