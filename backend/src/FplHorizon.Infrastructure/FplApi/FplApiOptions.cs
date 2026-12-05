namespace FplHorizon.Infrastructure.FplApi;

public sealed class FplApiOptions
{
    public const string SectionName = "FplApi";

    public string BaseUrl { get; set; } = "https://fantasy.premierleague.com/api/";
    public string UserAgent { get; set; } = "FplHorizon/1.0";
}