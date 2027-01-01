using FplHorizon.Application.Sync;
using MediatR;

namespace FplHorizon.Api.Endpoints;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/catalog")
            .WithTags("Catalog");

        group.MapPost("/sync", async (ISender sender, CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new SyncFplCatalogCommand(), cancellationToken);
            return Results.Ok(result);
        })
        .WithName("SyncCatalog");

        return app;
    }
}
