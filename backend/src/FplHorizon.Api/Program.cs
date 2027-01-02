using FplHorizon.Api.Endpoints;
using FplHorizon.Api.Middleware;
using FplHorizon.Application;
using FplHorizon.Infrastructure;
using FplHorizon.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendCors", policy =>
    {
        var section = builder.Configuration.GetSection("Cors:AllowedOrigins");
        var allowedOrigins = section.Get<string[]>();

        if (allowedOrigins is null || allowedOrigins.Length == 0)
        {
            var raw = section.Value;
            allowedOrigins = string.IsNullOrWhiteSpace(raw)
                ? ["http://localhost:5173"]
                : raw.Split([',', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        }

        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

var applyMigrationsOnStartup = app.Configuration.GetValue<bool?>("Database:ApplyMigrationsOnStartup")
    ?? app.Environment.IsDevelopment();

if (applyMigrationsOnStartup)
{
    await using var scope = app.Services.CreateAsyncScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<FplDbContext>();
    await dbContext.Database.MigrateAsync();
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "FplHorizon API v1");
    });
}

app.UseCors("FrontendCors");

app.MapHealthEndpoints();
app.MapCatalogEndpoints();
app.MapSquadEndpoints();
app.MapPlanEndpoints();

await app.RunAsync();
