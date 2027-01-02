import type { PlayerProjection, SquadProjection } from "@/lib/api";

export interface PlannedTransfer {
  outKey: string;
  outName: string;
  inName: string;
  inPosition: string;
  inPrice: number;
  inProjectedXp: number;
}

export interface PlannerState {
  starterIds: string[];
  captainId: string | null;
  viceCaptainId: string | null;
  swapCount: number;
  transfers: PlannedTransfer[];
}

export function playerKey(player: PlayerProjection, index: number): string {
  return `${player.id}::${index}`;
}

export function createInitialPlannerState(
  projection: SquadProjection,
): PlannerState {
  const keys = projection.players.map((p, idx) => playerKey(p, idx));
  const explicitStarters = projection.players
    .map((p, idx) => (p.isStarter ? playerKey(p, idx) : null))
    .filter((k): k is string => k !== null);

  const starterIds =
    explicitStarters.length >= 11
      ? explicitStarters.slice(0, 11)
      : keys.slice(0, 11);

  const captainIdx = projection.players.findIndex((p) => p.isCaptain);
  const viceIdx = projection.players.findIndex((p) => p.isViceCaptain);

  const starterSet = new Set(starterIds);
  const fallbackCaptain = starterIds[0] ?? keys[0] ?? null;
  const captainKey =
    captainIdx >= 0 && starterSet.has(keys[captainIdx])
      ? keys[captainIdx]
      : fallbackCaptain;

  const viceKey =
    viceIdx >= 0 && keys[viceIdx] !== captainKey
      ? keys[viceIdx]
      : (starterIds.find((k) => k !== captainKey) ?? null);

  return {
    starterIds,
    captainId: captainKey,
    viceCaptainId: viceKey,
    swapCount: 0,
    transfers: [],
  };
}

export function computeEffectiveXp(
  projection: SquadProjection,
  state: PlannerState,
  gameweekFilter: number | "ALL" = "ALL",
): {
  xiXp: number;
  benchXp: number;
  captainBonus: number;
  starterCount: number;
  transferDeltaXp: number;
} {
  const starterSet = new Set(state.starterIds);

  const scoreFor = (player: PlayerProjection): number => {
    if (gameweekFilter === "ALL") return player.totalPoints;
    const match = player.gameweeks.find((g) => g.gameweek === gameweekFilter);
    return match ? match.points : 0;
  };

  let xiBase = 0;
  let benchXp = 0;
  let captainBonus = 0;

  const outXpByKey = new Map<string, number>();

  projection.players.forEach((player, idx) => {
    const key = playerKey(player, idx);
    const pts = scoreFor(player);
    outXpByKey.set(key, pts);

    if (starterSet.has(key)) {
      xiBase += pts;
      if (key === state.captainId) {
        captainBonus = pts;
      }
    } else {
      benchXp += pts;
    }
  });

  const transferDeltaXp = state.transfers.reduce((delta, t) => {
    const outXp = outXpByKey.get(t.outKey) ?? 0;
    return delta + (t.inProjectedXp - outXp);
  }, 0);

  return {
    xiXp: xiBase + captainBonus + transferDeltaXp,
    benchXp,
    captainBonus,
    starterCount: state.starterIds.length,
    transferDeltaXp,
  };
}

export function toggleStarterSwap(
  state: PlannerState,
  targetKey: string,
): PlannerState {
  const set = new Set(state.starterIds);
  const isStarter = set.has(targetKey);

  if (isStarter) {
    set.delete(targetKey);
    return {
      ...state,
      starterIds: Array.from(set),
      captainId: state.captainId === targetKey ? null : state.captainId,
      viceCaptainId:
        state.viceCaptainId === targetKey ? null : state.viceCaptainId,
      swapCount: state.swapCount + 1,
    };
  }

  if (set.size >= 11) {
    return state;
  }

  set.add(targetKey);
  return {
    ...state,
    starterIds: Array.from(set),
    captainId: state.captainId ?? targetKey,
    swapCount: state.swapCount + 1,
  };
}
