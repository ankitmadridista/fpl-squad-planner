using MediatR;

namespace FplHorizon.Application.Squads.Plans;

public sealed record PlannedTransferDto(
    string OutKey,
    string OutName,
    string InName,
    string InPosition,
    decimal InPrice,
    decimal InProjectedXp
);

public sealed record SquadPlanDto(
    int ManagerId,
    int Horizon,
    IReadOnlyList<string> StarterIds,
    string? CaptainId,
    string? ViceCaptainId,
    IReadOnlyList<PlannedTransferDto> Transfers,
    DateTimeOffset UpdatedAtUtc
);

public sealed record SaveSquadPlanRequest(
    int Horizon,
    IReadOnlyList<string> StarterIds,
    string? CaptainId,
    string? ViceCaptainId,
    IReadOnlyList<PlannedTransferDto> Transfers
);

public sealed record GetSquadPlanQuery(int ManagerId, int Horizon)
    : IRequest<SquadPlanDto?>;

public sealed record SaveSquadPlanCommand(
    int ManagerId,
    int Horizon,
    IReadOnlyList<string> StarterIds,
    string? CaptainId,
    string? ViceCaptainId,
    IReadOnlyList<PlannedTransferDto> Transfers
) : IRequest<SquadPlanDto>;
