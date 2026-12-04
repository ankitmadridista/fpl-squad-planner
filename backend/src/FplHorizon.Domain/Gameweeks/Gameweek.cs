using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Gameweeks;

public sealed class Gameweek : Entity<int>
{
    public string Name { get; private set; } = string.Empty;
    public DateTimeOffset DeadlineTime { get; private set; }
    public bool IsCurrent { get; private set; }
    public bool IsNext { get; private set; }
    public bool Finished { get; private set; }

    private Gameweek() { }

    private Gameweek(
        int id,
        string name,
        DateTimeOffset deadlineTime,
        bool isCurrent,
        bool isNext,
        bool finished)
        : base(id)
    {
        UpdateSchedule(name, deadlineTime, isCurrent, isNext, finished);
    }

    public static Gameweek Create(
        int id,
        string name,
        DateTimeOffset deadlineTime,
        bool isCurrent,
        bool isNext,
        bool finished)
    {
        if (id <= 0)
            throw new DomainException("Gameweek ID must be greater than zero.");

        return new Gameweek(id, name, deadlineTime, isCurrent, isNext, finished);
    }

    public void UpdateSchedule(
        string name,
        DateTimeOffset deadlineTime,
        bool isCurrent,
        bool isNext,
        bool finished)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Gameweek name is required.");

        Name = name.Trim();
        DeadlineTime = deadlineTime;
        IsCurrent = isCurrent;
        IsNext = isNext;
        Finished = finished;
    }
}