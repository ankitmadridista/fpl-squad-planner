namespace FplHorizon.Domain.Players;

public enum PlayerStatus
{
    Available = 1,   // FPL: 'a'
    Injured = 2,     // FPL: 'i'
    Doubtful = 3,    // FPL: 'd'
    Suspended = 4,   // FPL: 's'
    Unavailable = 5  // FPL: 'u'
}