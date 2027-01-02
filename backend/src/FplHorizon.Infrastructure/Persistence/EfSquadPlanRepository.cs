using System.Text.Json;
using FplHorizon.Application.Squads.Plans;
using Microsoft.EntityFrameworkCore;

namespace FplHorizon.Infrastructure.Persistence;

public sealed class SquadPlanEntity
{
    public int ManagerId { get; set; }
    public int Horizon { get; set; }
    public string PayloadJson { get; set; } = "{}";
    public DateTimeOffset UpdatedAtUtc { get; set; }
}

public sealed class EfSquadPlanRepository(FplDbContext dbContext) : ISquadPlanRepository
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    public async Task<SquadPlanDto?> GetAsync(
        int managerId,
        int horizon,
        CancellationToken cancellationToken)
    {
        var row = await dbContext.Set<SquadPlanEntity>()
            .AsNoTracking()
            .FirstOrDefaultAsync(
                x => x.ManagerId == managerId && x.Horizon == horizon,
                cancellationToken);

        return row is null
            ? null
            : JsonSerializer.Deserialize<SquadPlanDto>(row.PayloadJson, SerializerOptions);
    }

    public async Task<SquadPlanDto> UpsertAsync(
        SquadPlanDto plan,
        CancellationToken cancellationToken)
    {
        var json = JsonSerializer.Serialize(plan, SerializerOptions);
        var set = dbContext.Set<SquadPlanEntity>();

        var existing = await set.FirstOrDefaultAsync(
            x => x.ManagerId == plan.ManagerId && x.Horizon == plan.Horizon,
            cancellationToken);

        if (existing is null)
        {
            set.Add(new SquadPlanEntity
            {
                ManagerId = plan.ManagerId,
                Horizon = plan.Horizon,
                PayloadJson = json,
                UpdatedAtUtc = plan.UpdatedAtUtc
            });
        }
        else
        {
            existing.PayloadJson = json;
            existing.UpdatedAtUtc = plan.UpdatedAtUtc;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return plan;
    }
}
