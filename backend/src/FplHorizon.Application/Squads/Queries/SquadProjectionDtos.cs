namespace FplHorizon.Application.Squads.Queries;

public sealed record SquadProjectionResponse(
    int ManagerId,
    string ManagerName,
    string TeamName,
    int BaseGameweek,
    decimal BankMillions,
    IReadOnlyList<GameweekHeaderDto> TargetGameweeks,
    IReadOnlyList<ProjectedPlayerDto> Squad);

public sealed record GameweekHeaderDto(
    int GameweekId,
    string Name,
    DateTimeOffset DeadlineTime);

public sealed record ProjectedPlayerDto(
    int PlayerId,
    string WebName,
    int PositionId,
    int TeamId,
    string TeamShortName,
    decimal CurrentPriceMillions,
    string Status,
    string? News,
    int InitialSquadSlot,
    bool IsCaptain,
    bool IsViceCaptain,
    IReadOnlyDictionary<int, IReadOnlyList<FixtureBadgeDto>> FixturesByGameweek);

public sealed record FixtureBadgeDto(
    int FixtureId,
    string OpponentShortName,
    bool IsHome,
    int Difficulty);