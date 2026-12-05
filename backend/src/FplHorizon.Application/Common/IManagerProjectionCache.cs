using FplHorizon.Application.Squads.Queries;

namespace FplHorizon.Application.Common;

public interface IManagerProjectionCache
{
    Task<SquadProjectionResponse?> GetAsync(string cacheKey, CancellationToken cancellationToken = default);
    Task SetAsync(string cacheKey, SquadProjectionResponse response, TimeSpan ttl, CancellationToken cancellationToken = default);
}