using FplHorizon.Application.Squads.Plans;
using MediatR;

namespace FplHorizon.Api.Endpoints;

public static class PlanEndpoints
{
    private static readonly int[] AllowedHorizons = [3, 5, 8];
    private const int MaxStarterIds = 11;
    private const int MaxTransfers = 30;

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
            if (managerId <= 0)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["managerId"] = ["Manager ID must be a positive integer."]
                });
            }

            var effectiveHorizon = horizon ?? 5;
            if (!AllowedHorizons.Contains(effectiveHorizon))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["horizon"] = [$"Horizon must be one of: {string.Join(", ", AllowedHorizons)}."]
                });
            }

            var plan = await sender.Send(
                new GetSquadPlanQuery(managerId, effectiveHorizon),
                cancellationToken);

            return plan is null
                ? Results.NotFound()
                : Results.Ok(plan);
        })
        .WithName("GetSquadPlan");

        group.MapPut("/{managerId:int}/plan", async (
            int managerId,
            int? horizon,
            SaveSquadPlanRequest? request,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var errors = new Dictionary<string, string[]>();

            if (managerId <= 0)
            {
                errors["managerId"] = ["Manager ID must be a positive integer."];
            }

            if (request is null)
            {
                return Results.Problem(
                    title: "Invalid Request",
                    detail: "Plan payload is required.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            var effectiveHorizon = request.Horizon > 0
                ? request.Horizon
                : (horizon ?? 5);

            if (!AllowedHorizons.Contains(effectiveHorizon))
            {
                errors["horizon"] = [$"Horizon must be one of: {string.Join(", ", AllowedHorizons)}."];
            }

            var starterIds = request.StarterIds ?? [];
            if (starterIds.Count > MaxStarterIds)
            {
                errors["starterIds"] = [$"Starting XI cannot exceed {MaxStarterIds} players."];
            }
            else if (starterIds.Distinct(StringComparer.Ordinal).Count() != starterIds.Count)
            {
                errors["starterIds"] = ["Starting XI cannot contain duplicate player IDs."];
            }

            var transfers = request.Transfers ?? [];
            if (transfers.Count > MaxTransfers)
            {
                errors["transfers"] = [$"Transfers cannot exceed {MaxTransfers} entries."];
            }

            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var command = new SaveSquadPlanCommand(
                managerId,
                effectiveHorizon,
                starterIds,
                request.CaptainId,
                request.ViceCaptainId,
                transfers);

            var saved = await sender.Send(command, cancellationToken);
            return Results.Ok(saved);
        })
        .WithName("SaveSquadPlan");

        return app;
    }
}
