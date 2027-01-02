using FplHorizon.Api.Endpoints;
using FplHorizon.Api.Middleware;
using FplHorizon.Application;
using FplHorizon.Infrastructure;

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


app.Run();
