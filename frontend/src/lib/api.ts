const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "https://fpl-squad-planner.onrender.com";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

import type { PlannedTransfer, PlannerState } from "@/lib/planner";

export interface HealthResponse {
  status: string;
  service: string;
  timestampUtc: string;
}

export interface GwProjection {
  gameweek: number;
  points: number;
  opponent?: string;
  isHome?: boolean;
}

export interface PlayerProjection {
  id: number | string;
  name: string;
  position?: string;
  team?: string;
  price?: number;
  ownership?: number;
  isStarter?: boolean;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  totalPoints: number;
  gameweeks: GwProjection[];
}

export interface SquadProjection {
  managerId: number | string;
  managerName?: string;
  horizon: number;
  teamValue?: number;
  bank?: number;
  freeTransfers?: number;
  projectedPointsTotal?: number;
  players: PlayerProjection[];
  raw: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function parseGameweeks(record: Record<string, unknown>): GwProjection[] {
  const candidates =
    record.gameweeks ??
    record.projections ??
    record.gwProjections ??
    record.fixtures;
  if (Array.isArray(candidates)) {
    return candidates.map((item, idx) => {
      const row = asRecord(item) ?? {};
      return {
        gameweek: asNumber(row.gameweek ?? row.gw ?? row.event, idx + 1),
        points: asNumber(
          row.points ?? row.projectedPoints ?? row.xP ?? row.value,
          0,
        ),
        opponent: typeof row.opponent === "string" ? row.opponent : undefined,
        isHome: typeof row.isHome === "boolean" ? row.isHome : undefined,
      };
    });
  }

  const pointsByGw = asRecord(record.pointsByGameweek ?? record.gwPoints);
  if (pointsByGw) {
    return Object.entries(pointsByGw)
      .map(([gw, pts]) => ({
        gameweek: asNumber(gw, 0),
        points: asNumber(pts, 0),
      }))
      .sort((a, b) => a.gameweek - b.gameweek);
  }

  return [];
}

function normalizeProjection(
  raw: unknown,
  fallbackManagerId: number | string,
  fallbackHorizon: number,
): SquadProjection {
  const root = asRecord(raw) ?? {};
  const rawPlayers =
    (Array.isArray(root.players) && root.players) ||
    (Array.isArray(root.squad) && root.squad) ||
    (Array.isArray(root.picks) && root.picks) ||
    [];

  const players: PlayerProjection[] = rawPlayers.map((item, idx) => {
    const row = asRecord(item) ?? {};
    const playerObj = asRecord(row.player) ?? row;
    const gameweeks =
      parseGameweeks(row).length > 0
        ? parseGameweeks(row)
        : parseGameweeks(playerObj);
    const computedTotal = gameweeks.reduce((sum, g) => sum + g.points, 0);

    return {
      id: (playerObj.id ?? row.id ?? row.element ?? idx) as number | string,
      name: String(
        playerObj.name ??
          playerObj.webName ??
          playerObj.web_name ??
          `Player ${idx + 1}`,
      ),
      position:
        typeof (playerObj.position ?? row.position ?? playerObj.elementType) ===
        "string"
          ? String(playerObj.position ?? row.position ?? playerObj.elementType)
          : undefined,
      team:
        typeof (playerObj.team ?? playerObj.teamName ?? row.team) === "string"
          ? String(playerObj.team ?? playerObj.teamName ?? row.team)
          : undefined,
      price:
        playerObj.price !== undefined || row.price !== undefined
          ? asNumber(playerObj.price ?? row.price)
          : undefined,
      ownership:
        playerObj.ownership !== undefined || row.ownership !== undefined
          ? asNumber(playerObj.ownership ?? row.ownership)
          : undefined,
      isStarter: Boolean(
        row.isStarter ??
        row.starter ??
        (typeof row.multiplier === "number" && row.multiplier > 0),
      ),
      isCaptain: Boolean(row.isCaptain ?? row.captain),
      isViceCaptain: Boolean(row.isViceCaptain ?? row.viceCaptain),
      totalPoints: asNumber(
        row.totalPoints ??
          row.projectedPoints ??
          row.xPTotal ??
          playerObj.totalPoints,
        computedTotal,
      ),
      gameweeks,
    };
  });

  return {
    managerId: (root.managerId ?? root.entryId ?? fallbackManagerId) as
      | number
      | string,
    managerName:
      typeof root.managerName === "string" ? root.managerName : undefined,
    horizon: asNumber(root.horizon, fallbackHorizon),
    teamValue:
      root.teamValue !== undefined ? asNumber(root.teamValue) : undefined,
    bank: root.bank !== undefined ? asNumber(root.bank) : undefined,
    freeTransfers:
      root.freeTransfers !== undefined
        ? asNumber(root.freeTransfers)
        : undefined,
    projectedPointsTotal:
      root.projectedPointsTotal !== undefined
        ? asNumber(root.projectedPointsTotal)
        : undefined,
    players,
    raw,
  };
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `API ${response.status} (${response.statusText}) for ${path}: ${body}`,
    );
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export async function getSquadProjection(
  managerId: number | string = 2483950,
  horizon = 5,
): Promise<SquadProjection> {
  const params = new URLSearchParams({ horizon: String(horizon) });
  const raw = await requestJson<unknown>(
    `/api/managers/${managerId}/projection?${params.toString()}`,
  );
  return normalizeProjection(raw, managerId, horizon);
}

export interface SquadPlanPayload {
  managerId: number;
  horizon: number;
  starterIds: string[];
  captainId: string | null;
  viceCaptainId: string | null;
  transfers: PlannedTransfer[];
  updatedAtUtc?: string;
}

export function getSavedSquadPlan(
  managerId: number | string,
  horizon: number,
): Promise<SquadPlanPayload> {
  const params = new URLSearchParams({ horizon: String(horizon) });
  return requestJson<SquadPlanPayload>(
    `/api/managers/${managerId}/plan?${params.toString()}`,
  );
}

export function saveSquadPlan(
  managerId: number | string,
  horizon: number,
  state: PlannerState,
): Promise<SquadPlanPayload> {
  const payload: SquadPlanPayload = {
    managerId: Number(managerId),
    horizon,
    starterIds: state.starterIds,
    captainId: state.captainId,
    viceCaptainId: state.viceCaptainId,
    transfers: state.transfers,
  };

  return requestJson<SquadPlanPayload>(`/api/managers/${managerId}/plan`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

