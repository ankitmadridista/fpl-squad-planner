namespace FplHorizon.Api.Endpoints;

public static class HealthEndpoints
{
    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/health", () => Results.Ok(new
        {
            status = "healthy",
            service = "FplHorizon.Api",
            timestampUtc = DateTimeOffset.UtcNow
        }))
        .WithName("GetHealth")
        .WithTags("Health");

        return app;
    }
}
