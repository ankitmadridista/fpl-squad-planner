const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "https://fpl-squad-planner.onrender.com";
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export interface HealthResponse {
  status: string;
  service: string;
  timestampUtc: string;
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
    throw new Error(`API ${response.status} (${response.statusText}) for ${path}: ${body}`);
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export function getSquadProjection<TProjection = unknown>(
  managerId: number | string = 2483950,
  horizon = 5
): Promise<TProjection> {
  const params = new URLSearchParams({ horizon: String(horizon) });
  return requestJson<TProjection>(`/api/managers/${managerId}/projection?${params.toString()}`);
}
