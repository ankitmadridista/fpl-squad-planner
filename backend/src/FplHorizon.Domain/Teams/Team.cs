using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Teams;

public sealed class Team : Entity<int>
{
    public string Name { get; private set; } = string.Empty;
    public string ShortName { get; private set; } = string.Empty;
    public int StrengthOverallHome { get; private set; }
    public int StrengthOverallAway { get; private set; }

    private Team() { }

    private Team(int id, string name, string shortName, int strengthOverallHome, int strengthOverallAway)
        : base(id)
    {
        UpdateDetails(name, shortName, strengthOverallHome, strengthOverallAway);
    }

    public static Team Create(
        int id,
        string name,
        string shortName,
        int strengthOverallHome,
        int strengthOverallAway)
    {
        if (id <= 0)
            throw new DomainException("Team ID must be greater than zero.");

        return new Team(id, name, shortName, strengthOverallHome, strengthOverallAway);
    }

    public void UpdateDetails(
        string name,
        string shortName,
        int strengthOverallHome,
        int strengthOverallAway)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Team name is required.");

        if (string.IsNullOrWhiteSpace(shortName))
            throw new DomainException("Team short name is required.");

        Name = name.Trim();
        ShortName = shortName.Trim().ToUpperInvariant();
        StrengthOverallHome = strengthOverallHome;
        StrengthOverallAway = strengthOverallAway;
    }
}