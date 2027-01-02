import type { PlayerProjection, SquadProjection } from "@/lib/api";
import { playerKey, type PlannerState } from "@/lib/planner";

export interface ValidationIssue {
  id: string;
  severity: "error" | "warning";
  message: string;
}

function normalizePos(pos?: string): "GKP" | "DEF" | "MID" | "FWD" | null {
  if (!pos) return null;
  const upper = pos.trim().toUpperCase();
  if (upper === "GKP" || upper === "GK" || upper === "G") return "GKP";
  if (upper === "DEF" || upper === "D") return "DEF";
  if (upper === "MID" || upper === "M") return "MID";
  if (upper === "FWD" || upper === "F" || upper === "FWD") return "FWD";
  return null;
}

export function validatePlannerState(
  projection: SquadProjection,
  state: PlannerState,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const starterSet = new Set(state.starterIds);

  if (starterSet.size !== state.starterIds.length) {
    issues.push({
      id: "duplicate-starters",
      severity: "warning",
      message: "Starting XI contains duplicate player entries.",
    });
  }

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

  if (state.viceCaptainId && !starterSet.has(state.viceCaptainId)) {
    issues.push({
      id: "bench-vc",
      severity: "warning",
      message: "Vice-Captain (VC) is currently on the bench.",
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
  const clubByKey = new Map<string, string>();
  const priceByKey = new Map<string, number>();
  const posByKey = new Map<string, "GKP" | "DEF" | "MID" | "FWD" | null>();

  projection.players.forEach((player: PlayerProjection, idx: number) => {
    const key = playerKey(player, idx);
    if (player.price !== undefined) {
      priceByKey.set(key, player.price);
    }
    const pos = normalizePos(player.position);
    posByKey.set(key, pos);

    if (player.team) {
      const club = player.team.trim();
      clubByKey.set(key, club);
      clubCounts.set(club, (clubCounts.get(club) ?? 0) + 1);
    }
  });

  // Apply queued transfers to club counts (best-effort for open-beta sandbox)
  let missingOutPriceCount = 0;
  let netSpend = 0;

  for (const t of state.transfers) {
    const outClub = clubByKey.get(t.outKey);
    if (outClub) {
      clubCounts.set(outClub, Math.max(0, (clubCounts.get(outClub) ?? 0) - 1));
    }
    const inClub = t.inPosition ? undefined : undefined;
    void inClub;

    const outPrice = priceByKey.get(t.outKey);
    if (outPrice === undefined) {
      missingOutPriceCount += 1;
    } else {
      netSpend += t.inPrice - outPrice;
    }
  }

  clubCounts.forEach((count, club) => {
    if (count > 3) {
      issues.push({
        id: `club-${club}`,
        severity: "warning",
        message: `${club} has ${count} players (FPL max is 3).`,
      });
    }
  });

  // Starting XI formation check (only when positions are available)
  const xiPosCounts = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
  let knownXiPosCount = 0;
  starterSet.forEach((key) => {
    const pos = posByKey.get(key);
    if (pos) {
      xiPosCounts[pos] += 1;
      knownXiPosCount += 1;
    }
  });

  if (
    knownXiPosCount === state.starterIds.length &&
    state.starterIds.length === 11
  ) {
    if (xiPosCounts.GKP !== 1) {
      issues.push({
        id: "xi-gkp",
        severity: "error",
        message: `Starting XI needs 1 GKP (has ${xiPosCounts.GKP}).`,
      });
    }
    if (xiPosCounts.DEF < 3 || xiPosCounts.MID < 2 || xiPosCounts.FWD < 1) {
      issues.push({
        id: "xi-formation",
        severity: "warning",
        message: `Formation ${xiPosCounts.DEF}-${xiPosCounts.MID}-${xiPosCounts.FWD} is outside standard FPL minimums (3 DEF, 2 MID, 1 FWD).`,
      });
    }
  }

  if (projection.bank !== undefined && state.transfers.length > 0) {
    if (missingOutPriceCount > 0) {
      issues.push({
        id: "budget-partial",
        severity: "warning",
        message: `Budget check skipped for ${missingOutPriceCount} transfer(s) missing outgoing price data.`,
      });
    } else if (netSpend > projection.bank + 1e-6) {
      issues.push({
        id: "budget-exceeded",
        severity: "error",
        message: `Transfers exceed bank by £${(netSpend - projection.bank).toFixed(1)}m.`,
      });
    }
  }

  return issues;
}
