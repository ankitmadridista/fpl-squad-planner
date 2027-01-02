using MediatR;

namespace FplHorizon.Application.Squads.Plans;

public sealed class GetSquadPlanQueryHandler(ISquadPlanRepository repository)
    : IRequestHandler<GetSquadPlanQuery, SquadPlanDto?>
{
    public Task<SquadPlanDto?> Handle(
        GetSquadPlanQuery request,
        CancellationToken cancellationToken) =>
        repository.GetAsync(request.ManagerId, request.Horizon, cancellationToken);
}

public sealed class SaveSquadPlanCommandHandler(ISquadPlanRepository repository)
    : IRequestHandler<SaveSquadPlanCommand, SquadPlanDto>
{
    public Task<SquadPlanDto> Handle(
        SaveSquadPlanCommand request,
        CancellationToken cancellationToken)
    {
        var dto = new SquadPlanDto(
            request.ManagerId,
            request.Horizon,
            request.StarterIds,
            request.CaptainId,
            request.ViceCaptainId,
            request.Transfers,
            DateTimeOffset.UtcNow);

        return repository.UpsertAsync(dto, cancellationToken);
    }
}
