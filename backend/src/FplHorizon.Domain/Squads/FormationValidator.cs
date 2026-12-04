using FplHorizon.Domain.Players;

namespace FplHorizon.Domain.Squads;

public static class FormationValidator
{
    public static bool IsValidStartingXi(IEnumerable<PlayerPosition> starterPositions)
    {
        var positions = starterPositions.ToList();
        if (positions.Count != 11)
            return false;

        var gkpCount = positions.Count(p => p == PlayerPosition.Goalkeeper);
        var defCount = positions.Count(p => p == PlayerPosition.Defender);
        var midCount = positions.Count(p => p == PlayerPosition.Midfielder);
        var fwdCount = positions.Count(p => p == PlayerPosition.Forward);

        return gkpCount == 1
            && defCount is >= 3 and <= 5
            && midCount is >= 2 and <= 5
            && fwdCount is >= 1 and <= 3;
    }

    public static bool IsValidFullSquad(
        IEnumerable<(int PlayerId, int TeamId, PlayerPosition Position)> players)
    {
        var list = players.ToList();
        if (list.Count != 15 || list.Select(x => x.PlayerId).Distinct().Count() != 15)
            return false;

        var validCounts =
            list.Count(x => x.Position == PlayerPosition.Goalkeeper) == 2 &&
            list.Count(x => x.Position == PlayerPosition.Defender) == 5 &&
            list.Count(x => x.Position == PlayerPosition.Midfielder) == 5 &&
            list.Count(x => x.Position == PlayerPosition.Forward) == 3;

        if (!validCounts)
            return false;

        return list.GroupBy(x => x.TeamId).All(g => g.Count() <= 3);
    }
}