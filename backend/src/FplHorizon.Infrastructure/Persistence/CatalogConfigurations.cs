using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Teams;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FplHorizon.Infrastructure.Persistence;

internal sealed class TeamConfiguration : IEntityTypeConfiguration<Team>
{
    public void Configure(EntityTypeBuilder<Team> builder)
    {
        builder.ToTable("teams");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedNever();
        builder.Property(t => t.Name).HasMaxLength(100).IsRequired();
        builder.Property(t => t.ShortName).HasMaxLength(10).IsRequired();
        builder.Property(t => t.StrengthOverallHome).IsRequired();
        builder.Property(t => t.StrengthOverallAway).IsRequired();
    }
}

internal sealed class GameweekConfiguration : IEntityTypeConfiguration<Gameweek>
{
    public void Configure(EntityTypeBuilder<Gameweek> builder)
    {
        builder.ToTable("gameweeks");
        builder.HasKey(g => g.Id);
        builder.Property(g => g.Id).ValueGeneratedNever();
        builder.Property(g => g.Name).HasMaxLength(50).IsRequired();
        builder.Property(g => g.DeadlineTime).IsRequired();
        builder.Property(g => g.IsCurrent).IsRequired();
        builder.Property(g => g.IsNext).IsRequired();
        builder.Property(g => g.Finished).IsRequired();
    }
}

internal sealed class PlayerConfiguration : IEntityTypeConfiguration<Player>
{
    public void Configure(EntityTypeBuilder<Player> builder)
    {
        builder.ToTable("players");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();
        builder.Property(p => p.WebName).HasMaxLength(100).IsRequired();
        builder.Property(p => p.TeamId).IsRequired();
        builder.Property(p => p.Position).HasConversion<int>().IsRequired();
        builder.Property(p => p.NowCost)
            .HasConversion(
                money => money.TenthsOfMillions,
                tenths => Money.FromTenths(tenths))
            .HasColumnName("now_cost_tenths")
            .IsRequired();
        builder.Property(p => p.Status).HasConversion<int>().IsRequired();
        builder.Property(p => p.News).HasMaxLength(500);
        builder.Property(p => p.Form).HasPrecision(6, 2).IsRequired();
        builder.Property(p => p.TotalPoints).IsRequired();

        builder.HasIndex(p => p.TeamId);
    }
}

internal sealed class FixtureConfiguration : IEntityTypeConfiguration<Fixture>
{
    public void Configure(EntityTypeBuilder<Fixture> builder)
    {
        builder.ToTable("fixtures");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.Id).ValueGeneratedNever();
        builder.Property(f => f.GameweekId);
        builder.Property(f => f.KickoffTime);
        builder.Property(f => f.HomeTeamId).IsRequired();
        builder.Property(f => f.AwayTeamId).IsRequired();
        builder.Property(f => f.HomeDifficulty).IsRequired();
        builder.Property(f => f.AwayDifficulty).IsRequired();
        builder.Property(f => f.Finished).IsRequired();

        builder.HasIndex(f => f.GameweekId);
        builder.HasIndex(f => new { f.HomeTeamId, f.AwayTeamId });
    }
}