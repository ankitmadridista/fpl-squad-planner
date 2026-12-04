using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Players;

public sealed class Player : Entity<int>
{
    public string WebName { get; private set; } = string.Empty;
    public int TeamId { get; private set; }
    public PlayerPosition Position { get; private set; }
    public Money NowCost { get; private set; } = Money.Zero;
    public PlayerStatus Status { get; private set; } = PlayerStatus.Available;
    public string? News { get; private set; }
    public decimal Form { get; private set; }
    public int TotalPoints { get; private set; }

    private Player() { }

    private Player(
        int id,
        string webName,
        int teamId,
        PlayerPosition position,
        Money nowCost,
        PlayerStatus status,
        string? news,
        decimal form,
        int totalPoints)
        : base(id)
    {
        UpdateCatalogData(webName, teamId, position, nowCost, status, news, form, totalPoints);
    }

    public static Player Create(
        int id,
        string webName,
        int teamId,
        PlayerPosition position,
        Money nowCost,
        PlayerStatus status,
        string? news,
        decimal form,
        int totalPoints)
    {
        if (id <= 0)
            throw new DomainException("Player ID must be greater than zero.");

        return new Player(id, webName, teamId, position, nowCost, status, news, form, totalPoints);
    }

    public void UpdateCatalogData(
        string webName,
        int teamId,
        PlayerPosition position,
        Money nowCost,
        PlayerStatus status,
        string? news,
        decimal form,
        int totalPoints)
    {
        if (string.IsNullOrWhiteSpace(webName))
            throw new DomainException("Player web name is required.");

        if (teamId <= 0)
            throw new DomainException("Team ID must be greater than zero.");

        if (!Enum.IsDefined(position))
            throw new DomainException("Invalid player position.");

        WebName = webName.Trim();
        TeamId = teamId;
        Position = position;
        NowCost = nowCost;
        Status = status;
        News = string.IsNullOrWhiteSpace(news) ? null : news.Trim();
        Form = form;
        TotalPoints = totalPoints;
    }
}