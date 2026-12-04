using FplHorizon.Domain.Common;

namespace FplHorizon.Domain.Players;

public sealed class Money : ValueObject
{
    public int TenthsOfMillions { get; }

    public decimal Millions => TenthsOfMillions / 10m;

    private Money(int tenthsOfMillions)
    {
        TenthsOfMillions = tenthsOfMillions;
    }

    public static Money FromTenths(int tenthsOfMillions)
    {
        if (tenthsOfMillions < 0)
            throw new DomainException("Money amount cannot be negative.");

        return new Money(tenthsOfMillions);
    }

    public static Money FromMillions(decimal millions)
    {
        if (millions < 0m)
            throw new DomainException("Money amount cannot be negative.");

        return new Money((int)Math.Round(millions * 10m, MidpointRounding.AwayFromZero));
    }

    public static Money Zero => new(0);

    public Money Add(Money other) => new(TenthsOfMillions + other.TenthsOfMillions);

    public Money Subtract(Money other)
    {
        var result = TenthsOfMillions - other.TenthsOfMillions;
        if (result < 0)
            throw new DomainException("Insufficient budget.");

        return new Money(result);
    }

    protected override IEnumerable<object?> GetEqualityComponents()
    {
        yield return TenthsOfMillions;
    }

    public override string ToString() => $"£{Millions:0.0}m";
}