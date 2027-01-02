import type { SquadProjection } from "@/lib/api";

const STORAGE_KEY_PREFIX = "fplhorizon:planner:v1:";
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CachedProjection {
  savedAt: number;
  data: SquadProjection;
}

export function readUrlPlannerParams(
  defaultManagerId = "2483950",
  defaultHorizon = 5,
): {
  managerId: string;
  horizon: number;
} {
  const params = new URLSearchParams(window.location.search);
  const managerId = params.get("manager")?.trim() || defaultManagerId;
  const rawHorizon = Number(params.get("horizon"));
  const horizon = [3, 5, 8].includes(rawHorizon) ? rawHorizon : defaultHorizon;
  return { managerId, horizon };
}

export function writeUrlPlannerParams(
  managerId: string,
  horizon: number,
): void {
  const url = new URL(window.location.href);
  url.searchParams.set("manager", managerId);
  url.searchParams.set("horizon", String(horizon));
  window.history.replaceState({}, "", url.toString());
}

export function readCachedProjection(
  managerId: string,
  horizon: number,
): SquadProjection | null {
  try {
    const key = `${STORAGE_KEY_PREFIX}${managerId}:${horizon}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as CachedProjection;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeCachedProjection(
  managerId: string,
  horizon: number,
  data: SquadProjection,
): void {
  try {
    const key = `${STORAGE_KEY_PREFIX}${managerId}:${horizon}`;
    const payload: CachedProjection = { savedAt: Date.now(), data };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore quota or private-mode storage errors
  }
}
