using FplHorizon.Application.Common;
using FplHorizon.Application.Squads.Queries;
using Microsoft.Extensions.Caching.Memory;

namespace FplHorizon.Infrastructure.Caching;

public sealed class MemoryManagerProjectionCache : IManagerProjectionCache
{
    private readonly IMemoryCache _memoryCache;

    public MemoryManagerProjectionCache(IMemoryCache memoryCache)
    {
        _memoryCache = memoryCache;
    }

    public Task<SquadProjectionResponse?> GetAsync(string cacheKey, CancellationToken cancellationToken = default)
    {
        _memoryCache.TryGetValue(cacheKey, out SquadProjectionResponse? value);
        return Task.FromResult(value);
    }

    public Task SetAsync(
        string cacheKey,
        SquadProjectionResponse response,
        TimeSpan ttl,
        CancellationToken cancellationToken = default)
    {
        _memoryCache.Set(cacheKey, response, ttl);
        return Task.CompletedTask;
    }
}