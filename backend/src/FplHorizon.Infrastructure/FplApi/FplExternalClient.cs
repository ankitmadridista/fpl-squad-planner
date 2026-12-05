using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using FplHorizon.Application.Common;
using FplHorizon.Domain.Common;
using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Squads;
using FplHorizon.Domain.Teams;
using Microsoft.Extensions.Options;

namespace FplHorizon.Infrastructure.FplApi;

public sealed class FplExternalClient : IFplExternalClient
{
    private readonly HttpClient _httpClient;

    public FplExternalClient(HttpClient httpClient, IOptions<FplApiOptions> options)
    {
        _httpClient = httpClient;
        if (_httpClient.BaseAddress is null && !string.IsNullOrWhiteSpace(options.Value.BaseUrl))
        {
            _httpClient.BaseAddress = new Uri(options.Value.BaseUrl);
        }

        if (!_httpClient.DefaultRequestHeaders.Contains("User-Agent") &&
            !string.IsNullOrWhiteSpace(options.Value.UserAgent))
        {
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", options.Value.UserAgent);
        }
    }

    public async Task<FplStaticCatalogPayload> GetStaticCatalogAsync(CancellationToken cancellationToken = default)
    {
        var payload = await _httpClient.GetFromJsonAsync<BootstrapStaticDto>("bootstrap-static/", cancellationToken)
            ?? throw new DomainException("Failed to deserialize FPL bootstrap-static response.");

        var teams = payload.Teams
            .Select(t => Team.Create(
                t.Id,
                t.Name,
                t.ShortName,
                t.StrengthOverallHome,
                t.StrengthOverallAway))
            .ToList();

        var gameweeks = payload.Events
            .Select(e => Gameweek.Create(
                e.Id,
                e.Name,
                e.DeadlineTime,
                e.IsCurrent,
                e.IsNext,
                e.Finished))
            .ToList();

        var players = payload.Elements
            .Select(el => Player.Create(
                el.Id,
                el.WebName,
                el.Team,
                MapPosition(el.ElementType),
                Money.FromTenths(el.NowCost),
                MapStatus(el.Status),
                el.News,
                ParseForm(el.Form),
                el.TotalPoints))
            .ToList();

        return new FplStaticCatalogPayload(teams, gameweeks, players);
    }

    public async Task<IReadOnlyList<Fixture>> GetFixturesAsync(CancellationToken cancellationToken = default)
    {
        var items = await _httpClient.GetFromJsonAsync<List<FixtureDto>>("fixtures/", cancellationToken)
            ?? throw new DomainException("Failed to deserialize FPL fixtures response.");

        return items
            .Select(f => Fixture.Create(
                f.Id,
                f.Event,
                f.KickoffTime,
                f.TeamH,
                f.TeamA,
                f.TeamHDifficulty,
                f.TeamADifficulty,
                f.Finished))
            .ToList();
    }

    public async Task<ManagerEntryInfo> GetManagerEntryAsync(int managerId, CancellationToken cancellationToken = default)
    {
        var entry = await _httpClient.GetFromJsonAsync<ManagerEntryDto>($"entry/{managerId}/", cancellationToken)
            ?? throw new DomainException($"Manager {managerId} not found in FPL.");

        var fullName = $"{entry.PlayerFirstName} {entry.PlayerLastName}".Trim();
        return new ManagerEntryInfo(
            entry.Id,
            string.IsNullOrWhiteSpace(fullName) ? entry.Name : fullName,
            entry.Name);
    }

    public async Task<ManagerPicksSnapshot> GetManagerPicksAsync(
        int managerId,
        int eventId,
        CancellationToken cancellationToken = default)
    {
        var picksResponse = await _httpClient.GetFromJsonAsync<ManagerPicksDto>(
                $"entry/{managerId}/event/{eventId}/picks/",
                cancellationToken)
            ?? throw new DomainException($"Picks not found for manager {managerId} in gameweek {eventId}.");

        var slots = picksResponse.Picks
            .Select(p => SquadSlot.Create(p.Element, p.Position, p.IsCaptain, p.IsViceCaptain))
            .ToList();

        var bankTenths = picksResponse.EntryHistory?.Bank ?? 0;
        return new ManagerPicksSnapshot(eventId, bankTenths, slots);
    }

    private static PlayerPosition MapPosition(int elementType) => elementType switch
    {
        1 => PlayerPosition.Goalkeeper,
        2 => PlayerPosition.Defender,
        3 => PlayerPosition.Midfielder,
        4 => PlayerPosition.Forward,
        _ => throw new DomainException($"Unsupported FPL element_type: {elementType}")
    };

    private static PlayerStatus MapStatus(string? status) => status?.ToLowerInvariant() switch
    {
        "a" => PlayerStatus.Available,
        "i" => PlayerStatus.Injured,
        "d" => PlayerStatus.Doubtful,
        "s" => PlayerStatus.Suspended,
        "u" => PlayerStatus.Unavailable,
        _ => PlayerStatus.Available
    };

    private static decimal ParseForm(string? rawForm) =>
        decimal.TryParse(rawForm, NumberStyles.Any, CultureInfo.InvariantCulture, out var parsed)
            ? parsed
            : 0m;

    private sealed record BootstrapStaticDto(
        [property: JsonPropertyName("teams")] List<TeamDto> Teams,
        [property: JsonPropertyName("events")] List<EventDto> Events,
        [property: JsonPropertyName("elements")] List<ElementDto> Elements);

    private sealed record TeamDto(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("name")] string Name,
        [property: JsonPropertyName("short_name")] string ShortName,
        [property: JsonPropertyName("strength_overall_home")] int StrengthOverallHome,
        [property: JsonPropertyName("strength_overall_away")] int StrengthOverallAway);

    private sealed record EventDto(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("name")] string Name,
        [property: JsonPropertyName("deadline_time")] DateTimeOffset DeadlineTime,
        [property: JsonPropertyName("is_current")] bool IsCurrent,
        [property: JsonPropertyName("is_next")] bool IsNext,
        [property: JsonPropertyName("finished")] bool Finished);

    private sealed record ElementDto(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("web_name")] string WebName,
        [property: JsonPropertyName("team")] int Team,
        [property: JsonPropertyName("element_type")] int ElementType,
        [property: JsonPropertyName("now_cost")] int NowCost,
        [property: JsonPropertyName("status")] string? Status,
        [property: JsonPropertyName("news")] string? News,
        [property: JsonPropertyName("form")] string? Form,
        [property: JsonPropertyName("total_points")] int TotalPoints);

    private sealed record FixtureDto(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("event")] int? Event,
        [property: JsonPropertyName("kickoff_time")] DateTimeOffset? KickoffTime,
        [property: JsonPropertyName("team_h")] int TeamH,
        [property: JsonPropertyName("team_a")] int TeamA,
        [property: JsonPropertyName("team_h_difficulty")] int TeamHDifficulty,
        [property: JsonPropertyName("team_a_difficulty")] int TeamADifficulty,
        [property: JsonPropertyName("finished")] bool Finished);

    private sealed record ManagerEntryDto(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("name")] string Name,
        [property: JsonPropertyName("player_first_name")] string? PlayerFirstName,
        [property: JsonPropertyName("player_last_name")] string? PlayerLastName);

    private sealed record ManagerPicksDto(
        [property: JsonPropertyName("picks")] List<PickItemDto> Picks,
        [property: JsonPropertyName("entry_history")] EntryHistoryDto? EntryHistory);

    private sealed record PickItemDto(
        [property: JsonPropertyName("element")] int Element,
        [property: JsonPropertyName("position")] int Position,
        [property: JsonPropertyName("is_captain")] bool IsCaptain,
        [property: JsonPropertyName("is_vice_captain")] bool IsViceCaptain);

    private sealed record EntryHistoryDto(
        [property: JsonPropertyName("bank")] int Bank);
}