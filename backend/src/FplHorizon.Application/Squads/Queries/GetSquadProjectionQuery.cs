using FplHorizon.Application.Common;
using FplHorizon.Domain.Common;
using FplHorizon.Domain.Fixtures;
using MediatR;

namespace FplHorizon.Application.Squads.Queries;

public sealed record GetSquadProjectionQuery(int ManagerId, int Horizon = 5) : IRequest<SquadProjectionResponse>;

public sealed class GetSquadProjectionQueryHandler : IRequestHandler<GetSquadProjectionQuery, SquadProjectionResponse>
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(15);

    private readonly IFplCatalogRepository _catalogRepository;
    private readonly IFplExternalClient _fplClient;
    private readonly IManagerProjectionCache _cache;

    public GetSquadProjectionQueryHandler(
        IFplCatalogRepository catalogRepository,
        IFplExternalClient fplClient,
        IManagerProjectionCache cache)
    {
        _catalogRepository = catalogRepository;
        _fplClient = fplClient;
        _cache = cache;
    }

    public async Task<SquadProjectionResponse> Handle(GetSquadProjectionQuery request, CancellationToken cancellationToken)
    {
        if (request.ManagerId <= 0)
            throw new DomainException("FPL Manager ID must be greater than zero.");

        var horizon = Math.Clamp(request.Horizon, 1, 10);

        var gameweeks = await _catalogRepository.GetGameweeksAsync(cancellationToken);
        if (gameweeks.Count == 0)
            throw new DomainException("Gameweek catalog is empty. Run catalog sync first.");

        var baseGameweek = ResolveBaseGameweek(gameweeks);
        var cacheKey = $"proj:{request.ManagerId}:gw:{baseGameweek}:h:{horizon}";

        var cached = await _cache.GetAsync(cacheKey, cancellationToken);
        if (cached is not null)
            return cached;

        var targetGameweeks = gameweeks
            .Where(g => g.Id > baseGameweek)
            .OrderBy(g => g.Id)
            .Take(horizon)
            .ToList();

        var targetGwIds = targetGameweeks.Select(g => g.Id).ToList();

        var entryTask = _fplClient.GetManagerEntryAsync(request.ManagerId, cancellationToken);
        var picksTask = _fplClient.GetManagerPicksAsync(request.ManagerId, baseGameweek, cancellationToken);
        var teamsTask = _catalogRepository.GetTeamsAsync(cancellationToken);
        var playersTask = _catalogRepository.GetPlayersAsync(cancellationToken);
        var fixturesTask = _catalogRepository.GetFixturesForGameweeksAsync(targetGwIds, cancellationToken);

        await Task.WhenAll(entryTask, picksTask, teamsTask, playersTask, fixturesTask);

        var entry = await entryTask;
        var picks = await picksTask;
        var teamsById = (await teamsTask).ToDictionary(t => t.Id);
        var playersById = (await playersTask).ToDictionary(p => p.Id);
        var fixtures = await fixturesTask;

        // Pre-index fixtures by (TeamId, GameweekId) so DGWs have multiple items and BGWs have none.
        var teamGwFixtures = BuildTeamGameweekIndex(fixtures, teamsById);

        var projectedSquad = picks.Picks
            .OrderBy(slot => slot.PositionNumber)
            .Select(slot =>
            {
                var player = playersById.GetValueOrDefault(slot.PlayerId)
                    ?? throw new DomainException($"Player {slot.PlayerId} not found in catalog.");

                var team = teamsById.GetValueOrDefault(player.TeamId)
                    ?? throw new DomainException($"Team {player.TeamId} not found in catalog.");

                var fixturesByGw = new Dictionary<int, IReadOnlyList<FixtureBadgeDto>>();
                foreach (var gwId in targetGwIds)
                {
                    fixturesByGw[gwId] = teamGwFixtures.TryGetValue((player.TeamId, gwId), out var list)
                        ? list
                        : Array.Empty<FixtureBadgeDto>();
                }

                return new ProjectedPlayerDto(
                    PlayerId: player.Id,
                    WebName: player.WebName,
                    PositionId: (int)player.Position,
                    TeamId: player.TeamId,
                    TeamShortName: team.ShortName,
                    CurrentPriceMillions: player.NowCost.Millions,
                    Status: MapStatusCode(player.Status),
                    News: player.News,
                    InitialSquadSlot: slot.PositionNumber,
                    IsCaptain: slot.IsCaptain,
                    IsViceCaptain: slot.IsViceCaptain,
                    FixturesByGameweek: fixturesByGw);
            })
            .ToList();

        var response = new SquadProjectionResponse(
            ManagerId: entry.ManagerId,
            ManagerName: entry.ManagerName,
            TeamName: entry.TeamName,
            BaseGameweek: baseGameweek,
            BankMillions: picks.BankTenths / 10m,
            TargetGameweeks: targetGameweeks
                .Select(g => new GameweekHeaderDto(g.Id, g.Name, g.DeadlineTime))
                .ToList(),
            Squad: projectedSquad);

        await _cache.SetAsync(cacheKey, response, CacheTtl, cancellationToken);

        return response;
    }

    private static int ResolveBaseGameweek(IReadOnlyList<Domain.Gameweeks.Gameweek> gameweeks)
    {
        var current = gameweeks.FirstOrDefault(g => g.IsCurrent);
        if (current is not null)
            return current.Id;

        var lastFinished = gameweeks
            .Where(g => g.Finished)
            .OrderByDescending(g => g.Id)
            .FirstOrDefault();

        if (lastFinished is not null)
            return lastFinished.Id;

        var next = gameweeks.OrderBy(g => g.Id).FirstOrDefault();
        return next?.Id ?? 1;
    }

    private static Dictionary<(int TeamId, int GameweekId), List<FixtureBadgeDto>> BuildTeamGameweekIndex(
        IReadOnlyList<Fixture> fixtures,
        Dictionary<int, Domain.Teams.Team> teamsById)
    {
        var map = new Dictionary<(int TeamId, int GameweekId), List<FixtureBadgeDto>>();

        foreach (var fx in fixtures.Where(f => f.GameweekId.HasValue).OrderBy(f => f.KickoffTime))
        {
            var gwId = fx.GameweekId!.Value;

            if (teamsById.TryGetValue(fx.AwayTeamId, out var awayTeam))
            {
                var homeKey = (fx.HomeTeamId, gwId);
                if (!map.TryGetValue(homeKey, out var homeList))
                {
                    homeList = new List<FixtureBadgeDto>();
                    map[homeKey] = homeList;
                }
                homeList.Add(new FixtureBadgeDto(fx.Id, awayTeam.ShortName, IsHome: true, fx.HomeDifficulty));
            }

            if (teamsById.TryGetValue(fx.HomeTeamId, out var homeTeam))
            {
                var awayKey = (fx.AwayTeamId, gwId);
                if (!map.TryGetValue(awayKey, out var awayList))
                {
                    awayList = new List<FixtureBadgeDto>();
                    map[awayKey] = awayList;
                }
                awayList.Add(new FixtureBadgeDto(fx.Id, homeTeam.ShortName, IsHome: false, fx.AwayDifficulty));
            }
        }

        return map;
    }

    private static string MapStatusCode(Domain.Players.PlayerStatus status) => status switch
    {
        Domain.Players.PlayerStatus.Available => "a",
        Domain.Players.PlayerStatus.Injured => "i",
        Domain.Players.PlayerStatus.Doubtful => "d",
        Domain.Players.PlayerStatus.Suspended => "s",
        Domain.Players.PlayerStatus.Unavailable => "u",
        _ => "a"
    };
}