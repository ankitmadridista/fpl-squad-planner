using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Squads;
using FplHorizon.Domain.Teams;

namespace FplHorizon.Application.Common;

public sealed record FplStaticCatalogPayload(
    IReadOnlyList<Team> Teams,
    IReadOnlyList<Gameweek> Gameweeks,
    IReadOnlyList<Player> Players);

public sealed record ManagerEntryInfo(
    int ManagerId,
    string ManagerName,
    string TeamName);

public sealed record ManagerPicksSnapshot(
    int EventId,
    int BankTenths,
    IReadOnlyList<SquadSlot> Picks);

public interface IFplExternalClient
{
    Task<FplStaticCatalogPayload> GetStaticCatalogAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Fixture>> GetFixturesAsync(CancellationToken cancellationToken = default);
    Task<ManagerEntryInfo> GetManagerEntryAsync(int managerId, CancellationToken cancellationToken = default);
    Task<ManagerPicksSnapshot> GetManagerPicksAsync(int managerId, int eventId, CancellationToken cancellationToken = default);
}