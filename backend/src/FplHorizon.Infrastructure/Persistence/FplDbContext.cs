using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Teams;
using Microsoft.EntityFrameworkCore;

namespace FplHorizon.Infrastructure.Persistence;

public sealed class FplDbContext : DbContext
{
    public FplDbContext(DbContextOptions<FplDbContext> options) : base(options) { }

    public DbSet<Team> Teams => Set<Team>();
    public DbSet<Gameweek> Gameweeks => Set<Gameweek>();
    public DbSet<Player> Players => Set<Player>();
    public DbSet<Fixture> Fixtures => Set<Fixture>();
    public DbSet<SquadPlanEntity> SquadPlans => Set<SquadPlanEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(FplDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
