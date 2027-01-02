using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FplHorizon.Infrastructure.Persistence;

public sealed class SquadPlanConfiguration : IEntityTypeConfiguration<SquadPlanEntity>
{
    public void Configure(EntityTypeBuilder<SquadPlanEntity> builder)
    {
        builder.ToTable("squad_plans");
        builder.HasKey(x => new { x.ManagerId, x.Horizon });
        builder.Property(x => x.PayloadJson).HasColumnType("jsonb");
    }
}
