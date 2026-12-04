using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Squads;

public sealed class SquadSlot : ValueObject
{
    public int PlayerId { get; }
    public int PositionNumber { get; } // 1..11 = Starting XI, 12..15 = Bench (12 = GK sub, 13..15 = outfield bench)
    public bool IsCaptain { get; }
    public bool IsViceCaptain { get; }

    public bool IsStarter => PositionNumber is >= 1 and <= 11;

    private SquadSlot(int playerId, int positionNumber, bool isCaptain, bool isViceCaptain)
    {
        PlayerId = playerId;
        PositionNumber = positionNumber;
        IsCaptain = isCaptain;
        IsViceCaptain = isViceCaptain;
    }

    public static SquadSlot Create(int playerId, int positionNumber, bool isCaptain, bool isViceCaptain)
    {
        if (playerId <= 0)
            throw new DomainException("Player ID must be greater than zero.");

        if (positionNumber is < 1 or > 15)
            throw new DomainException("Squad position number must be between 1 and 15.");

        if (isCaptain && isViceCaptain)
            throw new DomainException("A player cannot be both captain and vice-captain.");

        return new SquadSlot(playerId, positionNumber, isCaptain, isViceCaptain);
    }

    protected override IEnumerable<object?> GetEqualityComponents()
    {
        yield return PlayerId;
        yield return PositionNumber;
        yield return IsCaptain;
        yield return IsViceCaptain;
    }
}