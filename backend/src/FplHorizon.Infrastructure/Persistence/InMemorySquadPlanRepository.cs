using FplHorizon.Application.Squads.Plans;
using System.Collections.Concurrent;

namespace FplHorizon.Infrastructure.Persistence;

public sealed class InMemorySquadPlanRepository : ISquadPlanRepository
{
    private readonly ConcurrentDictionary<string, SquadPlanDto> _plans = new();

    public Task<SquadPlanDto?> GetAsync(
        int managerId,
        int horizon,
        CancellationToken cancellationToken)
    {
        _plans.TryGetValue(Key(managerId, horizon), out var plan);
        return Task.FromResult(plan);
    }

    public Task<SquadPlanDto> UpsertAsync(
        SquadPlanDto plan,
        CancellationToken cancellationToken)
    {
        _plans[Key(plan.ManagerId, plan.Horizon)] = plan;
        return Task.FromResult(plan);
    }

    private static string Key(int managerId, int horizon) => $"{managerId}:{horizon}";
}
