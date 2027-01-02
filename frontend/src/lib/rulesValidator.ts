import type { PlayerProjection, SquadProjection } from "@/lib/api";
import { playerKey, type PlannerState } from "@/lib/planner";

export interface ValidationIssue {
  id: string;
  severity: "error" | "warning";
  message: string;
}

export function validatePlannerState(
  projection: SquadProjection,
  state: PlannerState,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const starterSet = new Set(state.starterIds);

  if (state.starterIds.length !== 11) {
    issues.push({
      id: "xi-count",
      severity: "error",
      message: `Starting XI has ${state.starterIds.length}/11 players.`,
    });
  }

  if (!state.captainId) {
    issues.push({
      id: "no-captain",
      severity: "error",
      message: "No Captain (C) selected.",
    });
  } else if (!starterSet.has(state.captainId)) {
    issues.push({
      id: "bench-captain",
      severity: "error",
      message: "Captain (C) is currently on the bench.",
    });
  }

  if (
    state.captainId &&
    state.viceCaptainId &&
    state.captainId === state.viceCaptainId
  ) {
    issues.push({
      id: "same-cap-vc",
      severity: "warning",
      message: "Captain and Vice-Captain should be different players.",
    });
  }

  const clubCounts = new Map<string, number>();
  const priceByKey = new Map<string, number>();

  projection.players.forEach((player: PlayerProjection, idx: number) => {
    const key = playerKey(player, idx);
    if (player.price !== undefined) {
      priceByKey.set(key, player.price);
    }
    if (player.team) {
      const club = player.team.trim();
      clubCounts.set(club, (clubCounts.get(club) ?? 0) + 1);
    }
  });

  clubCounts.forEach((count, club) => {
    if (count > 3) {
      issues.push({
        id: `club-${club}`,
        severity: "warning",
        message: `${club} has ${count} players (FPL max is 3).`,
      });
    }
  });

  if (projection.bank !== undefined && state.transfers.length > 0) {
    const netSpend = state.transfers.reduce((sum, t) => {
      const outPrice = priceByKey.get(t.outKey) ?? 0;
      return sum + (t.inPrice - outPrice);
    }, 0);

    if (netSpend > projection.bank + 1e-6) {
      issues.push({
        id: "budget-exceeded",
        severity: "error",
        message: `Transfers exceed bank by £${(netSpend - projection.bank).toFixed(1)}m.`,
      });
    }
  }

  return issues;
}
