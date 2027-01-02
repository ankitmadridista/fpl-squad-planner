using FplHorizon.Application.Squads.Plans;
using MediatR;

namespace FplHorizon.Api.Endpoints;

public static class PlanEndpoints
{
    public static IEndpointRouteBuilder MapPlanEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/managers")
            .WithTags("Managers");

        group.MapGet("/{managerId:int}/plan", async (
            int managerId,
            int? horizon,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var effectiveHorizon = horizon is > 0 ? horizon.Value : 5;
            var plan = await sender.Send(
                new GetSquadPlanQuery(managerId, effectiveHorizon),
                cancellationToken);

            return plan is null ? Results.NotFound() : Results.Ok(plan);
        })
        .WithName("GetSquadPlan");

        group.MapPut("/{managerId:int}/plan", async (
            int managerId,
            int? horizon,
            SaveSquadPlanRequest? request,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            if (request is null)
            {
                return Results.BadRequest("Plan payload is required.");
            }

            var effectiveHorizon = request.Horizon > 0
                ? request.Horizon
                : (horizon is > 0 ? horizon.Value : 5);

            var command = new SaveSquadPlanCommand(
                managerId,
                effectiveHorizon,
                request.StarterIds ?? [],
                request.CaptainId,
                request.ViceCaptainId,
                request.Transfers ?? []);

            var saved = await sender.Send(command, cancellationToken);
            return Results.Ok(saved);
        })
        .WithName("SaveSquadPlan");

        return app;
    }
}
