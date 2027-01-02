namespace FplHorizon.Application.Squads.Plans;

public interface ISquadPlanRepository
{
    Task<SquadPlanDto?> GetAsync(int managerId, int horizon, CancellationToken cancellationToken);

    Task<SquadPlanDto> UpsertAsync(SquadPlanDto plan, CancellationToken cancellationToken);
}
