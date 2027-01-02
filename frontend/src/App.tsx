import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlannerBoard } from "@/components/PlannerBoard";
import { ProjectionTable } from "@/components/ProjectionTable";
import { TransferSandbox } from "@/components/TransferSandbox";
import {
  API_BASE_URL,
  getHealth,
  getSquadProjection,
  type HealthResponse,
  type SquadProjection,
} from "@/lib/api";
import {
  computeEffectiveXp,
  createInitialPlannerState,
  toggleStarterSwap,
  type PlannerState,
} from "@/lib/planner";
import {
  readCachedProjection,
  readUrlPlannerParams,
  writeCachedProjection,
  writeUrlPlannerParams,
} from "@/lib/plannerStorage";
import { RulesBanner } from "@/components/RulesBanner";
import { validatePlannerState } from "@/lib/rulesValidator";

const HORIZON_OPTIONS = [3, 5, 8] as const;

export function App() {
  const initialParams = useMemo(() => readUrlPlannerParams("2483950", 5), []);
  const [managerIdInput, setManagerIdInput] = useState(initialParams.managerId);
  const [horizon, setHorizon] = useState<number>(initialParams.horizon);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [projection, setProjection] = useState<SquadProjection | null>(null);
  const [plannerState, setPlannerState] = useState<PlannerState>({
    starterIds: [],
    captainId: null,
    viceCaptainId: null,
    swapCount: 0,
    transfers: [],
  });
  const [viewMode, setViewMode] = useState<"board" | "table">("board");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRawJson, setShowRawJson] = useState(false);
  const [positionFilter, setPositionFilter] = useState<string>("ALL");

  const [selectedGw, setSelectedGw] = useState<number | "ALL">("ALL");

  const availableGameweeks = useMemo(() => {
    if (!projection) return [];
    const set = new Set<number>();
    projection.players.forEach((p) =>
      p.gameweeks.forEach((g) => set.add(g.gameweek)),
    );
    return Array.from(set).sort((a, b) => a - b);
  }, [projection]);

  const validationIssues = useMemo(() => {
    if (!projection) return [];
    return validatePlannerState(projection, plannerState);
  }, [projection, plannerState]);

  const loadPlanner = useCallback(
    async (
      targetManagerId: string,
      targetHorizon: number,
      options?: { forceRefresh?: boolean; isCancelled?: () => boolean },
    ) => {
      const cleanedId = targetManagerId.trim() || "2483950";
      const forceRefresh = options?.forceRefresh ?? false;
      const isCancelled = options?.isCancelled;

      writeUrlPlannerParams(cleanedId, targetHorizon);
      setLoading(true);
      setError(null);

      try {
        const healthData = await getHealth();
        if (isCancelled?.()) return;
        setHealth(healthData);

        const cached = !forceRefresh
          ? readCachedProjection(cleanedId, targetHorizon)
          : null;
        if (cached) {
          setProjection(cached);
          setPlannerState(createInitialPlannerState(cached));
          return;
        }

        const projectionData = await getSquadProjection(
          cleanedId,
          targetHorizon,
        );
        if (isCancelled?.()) return;
        writeCachedProjection(cleanedId, targetHorizon, projectionData);
        setProjection(projectionData);
        setPlannerState(createInitialPlannerState(projectionData));
      } catch (err) {
        if (isCancelled?.()) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      void loadPlanner(initialParams.managerId, initialParams.horizon, {
        isCancelled: () => cancelled,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [initialParams.horizon, initialParams.managerId, loadPlanner]);

  const positions = useMemo(() => {
    if (!projection) return ["ALL"];
    const set = new Set(
      projection.players
        .map((p) => p.position)
        .filter((pos): pos is string => Boolean(pos)),
    );
    return ["ALL", ...Array.from(set)];
  }, [projection]);

  const visiblePlayers = useMemo(() => {
    if (!projection) return [];
    if (positionFilter === "ALL") return projection.players;
    return projection.players.filter((p) => p.position === positionFilter);
  }, [projection, positionFilter]);

  const metrics = useMemo(() => {
    if (!projection) {
      return {
        xiXp: 0,
        benchXp: 0,
        captainBonus: 0,
        starterCount: 0,
        transferDeltaXp: 0,
      };
    }
    return computeEffectiveXp(projection, plannerState, selectedGw);
  }, [projection, plannerState, selectedGw]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 bg-neutral-950 px-6 py-8 text-neutral-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            FplHorizon Squad Planner
          </h1>
          <p className="text-xs text-neutral-400">{API_BASE_URL}</p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs">
          <Activity
            className={`h-3.5 w-3.5 ${health?.status === "healthy" ? "text-emerald-400" : "text-amber-400"}`}
          />
          <span>
            {health ? health.status : loading ? "connecting" : "offline"}
          </span>
        </div>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadPlanner(managerIdInput, horizon, { forceRefresh: true });
        }}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-neutral-800 bg-neutral-900/50 p-4"
      >
        <label className="flex flex-col gap-1.5 text-xs text-neutral-400">
          Manager ID
          <input
            type="text"
            value={managerIdInput}
            onChange={(e) => setManagerIdInput(e.target.value)}
            className="h-9 w-40 rounded-md border border-neutral-700 bg-neutral-950 px-3 text-sm text-neutral-100 outline-none focus:border-neutral-400"
          />
        </label>

        <div className="flex flex-col gap-1.5 text-xs text-neutral-400">
          <span>Horizon (GWs)</span>
          <div className="flex gap-1">
            {HORIZON_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setHorizon(option);
                  void loadPlanner(managerIdInput, option);
                }}
                className={`h-9 rounded-md border px-3 text-sm font-medium ${
                  horizon === option
                    ? "border-neutral-200 bg-neutral-100 text-neutral-950"
                    : "border-neutral-700 bg-neutral-950 text-neutral-300 hover:bg-neutral-800"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <Button type="submit" disabled={loading} className="h-9 gap-1.5">
          {loading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {loading ? "Loading..." : "Refresh Squad"}
        </Button>
      </form>

      {projection && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
            <div className="text-xs text-neutral-400">Effective XI xP</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-emerald-400">
              {metrics.xiXp.toFixed(1)}
            </div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
            <div className="text-xs text-neutral-400">Transfer Delta</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-sky-300">
              {metrics.transferDeltaXp >= 0 ? "+" : ""}
              {metrics.transferDeltaXp.toFixed(1)}
            </div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
            <div className="text-xs text-neutral-400">Bench xP</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">
              {metrics.benchXp.toFixed(1)}
            </div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
            <div className="text-xs text-neutral-400">Manager</div>
            <div className="mt-1 text-lg font-semibold tabular-nums">
              {projection.managerName ?? projection.managerId}
            </div>
          </div>
        </section>
      )}

      {error && (
        <pre className="overflow-auto rounded-lg border border-red-800 bg-red-950/60 p-4 text-xs text-red-200">
          {error}
        </pre>
      )}

      {projection && (
        <RulesBanner
          issues={validationIssues}
          gameweeks={availableGameweeks}
          selectedGw={selectedGw}
          onSelectGw={setSelectedGw}
          onExportSummary={() =>
            JSON.stringify(
              {
                managerId: projection.managerId,
                horizon,
                selectedGw,
                plannerState,
                metrics,
                issues: validationIssues,
              },
              null,
              2,
            )
          }
        />
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-neutral-800 bg-neutral-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewMode === "board"
                    ? "bg-neutral-100 text-neutral-950"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                XI / Bench Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewMode === "table"
                    ? "bg-neutral-100 text-neutral-950"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                GW Matrix
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {positions.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPositionFilter(pos)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    positionFilter === pos
                      ? "border-neutral-200 bg-neutral-100 text-neutral-950"
                      : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRawJson((prev) => !prev)}
            className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
          >
            {showRawJson ? "Hide Raw JSON" : "Show Raw JSON"}
          </button>
        </div>

        {viewMode === "board" ? (
          <PlannerBoard
            players={visiblePlayers}
            state={plannerState}
            onToggleSwap={(key) =>
              setPlannerState((prev) => toggleStarterSwap(prev, key))
            }
            onSetCaptain={(key) =>
              setPlannerState((prev) => ({
                ...prev,
                captainId: key,
                viceCaptainId:
                  prev.viceCaptainId === key ? null : prev.viceCaptainId,
              }))
            }
            onSetViceCaptain={(key) =>
              setPlannerState((prev) => ({
                ...prev,
                viceCaptainId: key,
                captainId: prev.captainId === key ? null : prev.captainId,
              }))
            }
            onReset={() =>
              projection &&
              setPlannerState(createInitialPlannerState(projection))
            }
          />
        ) : (
          <ProjectionTable players={visiblePlayers} horizon={horizon} />
        )}
      </section>

      {projection && (
        <TransferSandbox
          players={projection.players}
          transfers={plannerState.transfers}
          onAddTransfer={(transfer) =>
            setPlannerState((prev) => ({
              ...prev,
              transfers: [...prev.transfers, transfer],
            }))
          }
          onRemoveTransfer={(index) =>
            setPlannerState((prev) => ({
              ...prev,
              transfers: prev.transfers.filter((_, i) => i !== index),
            }))
          }
        />
      )}

      {showRawJson && projection && (
        <section className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
          <pre className="max-h-96 overflow-auto text-xs text-neutral-300">
            {JSON.stringify(projection.raw, null, 2)}
          </pre>
        </section>
      )}
    </main>
  );
}

export default App;
