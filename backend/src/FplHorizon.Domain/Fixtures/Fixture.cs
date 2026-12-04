using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Fixtures;

public sealed class Fixture : Entity<int>
{
    public int? GameweekId { get; private set; }
    public DateTimeOffset? KickoffTime { get; private set; }
    public int HomeTeamId { get; private set; }
    public int AwayTeamId { get; private set; }
    public int HomeDifficulty { get; private set; }
    public int AwayDifficulty { get; private set; }
    public bool Finished { get; private set; }

    private Fixture() { }

    private Fixture(
        int id,
        int? gameweekId,
        DateTimeOffset? kickoffTime,
        int homeTeamId,
        int awayTeamId,
        int homeDifficulty,
        int awayDifficulty,
        bool finished)
        : base(id)
    {
        UpdateMatchDetails(
            gameweekId,
            kickoffTime,
            homeTeamId,
            awayTeamId,
            homeDifficulty,
            awayDifficulty,
            finished);
    }

    public static Fixture Create(
        int id,
        int? gameweekId,
        DateTimeOffset? kickoffTime,
        int homeTeamId,
        int awayTeamId,
        int homeDifficulty,
        int awayDifficulty,
        bool finished)
    {
        if (id <= 0)
            throw new DomainException("Fixture ID must be greater than zero.");

        return new Fixture(
            id,
            gameweekId,
            kickoffTime,
            homeTeamId,
            awayTeamId,
            homeDifficulty,
            awayDifficulty,
            finished);
    }

    public void UpdateMatchDetails(
        int? gameweekId,
        DateTimeOffset? kickoffTime,
        int homeTeamId,
        int awayTeamId,
        int homeDifficulty,
        int awayDifficulty,
        bool finished)
    {
        if (homeTeamId <= 0 || awayTeamId <= 0)
            throw new DomainException("Home and away team IDs must be greater than zero.");

        if (homeTeamId == awayTeamId)
            throw new DomainException("A team cannot play against itself.");

        if (homeDifficulty is < 1 or > 5 || awayDifficulty is < 1 or > 5)
            throw new DomainException("Fixture difficulty must be between 1 and 5.");

        GameweekId = gameweekId;
        KickoffTime = kickoffTime;
        HomeTeamId = homeTeamId;
        AwayTeamId = awayTeamId;
        HomeDifficulty = homeDifficulty;
        AwayDifficulty = awayDifficulty;
        Finished = finished;
    }
}