using FplHorizon.Application.Squads.Queries;
using MediatR;

namespace FplHorizon.Api.Endpoints;

public static class SquadEndpoints
{
    public static IEndpointRouteBuilder MapSquadEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/managers")
            .WithTags("Managers");

        group.MapGet("/{managerId:int}/projection", async (
            int managerId,
            int? horizon,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var query = new GetSquadProjectionQuery(managerId, horizon ?? 5);
            var result = await sender.Send(query, cancellationToken);
            return Results.Ok(result);
        })
        .WithName("GetSquadProjection");

        return app;
    }
}
