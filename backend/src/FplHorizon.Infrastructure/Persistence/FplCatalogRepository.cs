using FplHorizon.Application.Common;
using FplHorizon.Domain.Fixtures;
using FplHorizon.Domain.Gameweeks;
using FplHorizon.Domain.Players;
using FplHorizon.Domain.Teams;
using Microsoft.EntityFrameworkCore;

namespace FplHorizon.Infrastructure.Persistence;

public sealed class FplCatalogRepository : IFplCatalogRepository
{
    private readonly FplDbContext _dbContext;

    public FplCatalogRepository(FplDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task UpsertCatalogAsync(
        IReadOnlyCollection<Team> teams,
        IReadOnlyCollection<Gameweek> gameweeks,
        IReadOnlyCollection<Player> players,
        IReadOnlyCollection<Fixture> fixtures,
        CancellationToken cancellationToken = default)
    {
        await UpsertEntitiesAsync(_dbContext, _dbContext.Teams, teams, cancellationToken);
        await UpsertEntitiesAsync(_dbContext, _dbContext.Gameweeks, gameweeks, cancellationToken);
        await UpsertEntitiesAsync(_dbContext, _dbContext.Players, players, cancellationToken);
        await UpsertEntitiesAsync(_dbContext, _dbContext.Fixtures, fixtures, cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Team>> GetTeamsAsync(CancellationToken cancellationToken = default) =>
        await _dbContext.Teams.AsNoTracking().ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Gameweek>> GetGameweeksAsync(CancellationToken cancellationToken = default) =>
        await _dbContext.Gameweeks.AsNoTracking().OrderBy(g => g.Id).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Player>> GetPlayersAsync(CancellationToken cancellationToken = default) =>
        await _dbContext.Players.AsNoTracking().ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Fixture>> GetFixturesForGameweeksAsync(
        IReadOnlyCollection<int> gameweekIds,
        CancellationToken cancellationToken = default)
    {
        if (gameweekIds.Count == 0)
            return Array.Empty<Fixture>();

        return await _dbContext.Fixtures
            .AsNoTracking()
            .Where(f => f.GameweekId.HasValue && gameweekIds.Contains(f.GameweekId.Value))
            .ToListAsync(cancellationToken);
    }

    private static async Task UpsertEntitiesAsync<TEntity>(
    FplDbContext dbContext,
    DbSet<TEntity> dbSet,
    IReadOnlyCollection<TEntity> incomingItems,
    CancellationToken cancellationToken)
    where TEntity : Domain.Common.Entity<int>
    {
        if (incomingItems.Count == 0)
            return;

        var incomingById = incomingItems.ToDictionary(x => x.Id);
        var ids = incomingById.Keys.ToList();

        var existingItems = await dbSet
            .Where(x => ids.Contains(x.Id))
            .ToListAsync(cancellationToken);

        var existingById = existingItems.ToDictionary(x => x.Id);

        foreach (var (id, incoming) in incomingById)
        {
            if (existingById.TryGetValue(id, out var existing))
            {
                dbContext.Entry(existing).CurrentValues.SetValues(incoming);
            }
            else
            {
                await dbSet.AddAsync(incoming, cancellationToken);
            }
        }
    }
}