import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { PlannerBoard } from "@/components/PlannerBoard";
import { PlannerControls } from "@/components/PlannerControls";
import { ProjectionTable } from "@/components/ProjectionTable";
import { RulesBanner } from "@/components/RulesBanner";
import { SquadMetricsStrip } from "@/components/SquadMetricsStrip";
import { TransferSandbox } from "@/components/TransferSandbox";
import {
  API_BASE_URL,
  getHealth,
  getSavedSquadPlan,
  getSquadProjection,
  saveSquadPlan,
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
import { validatePlannerState } from "@/lib/rulesValidator";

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
  const [savingPlan, setSavingPlan] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [planStatus, setPlanStatus] = useState<string | null>(null);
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
      setPlanStatus(null);

      try {
        const healthData = await getHealth();
        if (isCancelled?.()) return;
        setHealth(healthData);

        const cached = !forceRefresh
          ? readCachedProjection(cleanedId, targetHorizon)
          : null;

        let activeProjection = cached;
        if (!activeProjection) {
          activeProjection = await getSquadProjection(cleanedId, targetHorizon);
          if (isCancelled?.()) return;
          writeCachedProjection(cleanedId, targetHorizon, activeProjection);
        }

        setProjection(activeProjection);
        const fallbackState = createInitialPlannerState(activeProjection);

        try {
          const saved = await getSavedSquadPlan(cleanedId, targetHorizon);
          if (isCancelled?.()) return;
          setPlannerState({
            starterIds: saved.starterIds,
            captainId: saved.captainId,
            viceCaptainId: saved.viceCaptainId,
            swapCount: 0,
            transfers: saved.transfers,
          });
          setPlanStatus(
            saved.updatedAtUtc
              ? `Loaded saved draft (${new Date(saved.updatedAtUtc).toLocaleTimeString()})`
              : "Loaded saved draft",
          );
        } catch (planErr) {
          if (isCancelled?.()) return;
          setPlannerState(fallbackState);
          const msg = planErr instanceof Error ? planErr.message : "";
          if (!msg.includes("404")) {
            setPlanStatus("Using default lineup (could not check saved draft)");
          }
        }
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

  const handleSaveDraft = useCallback(async () => {
    if (!projection) return;
    const cleanedId = managerIdInput.trim() || "2483950";
    setSavingPlan(true);
    setError(null);
    try {
      const saved = await saveSquadPlan(cleanedId, horizon, plannerState);
      setPlanStatus(
        saved.updatedAtUtc
          ? `Saved draft at ${new Date(saved.updatedAtUtc).toLocaleTimeString()}`
          : "Saved draft",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingPlan(false);
    }
  }, [horizon, managerIdInput, plannerState, projection]);

  const handleLoadDraft = useCallback(async () => {
    if (!projection) return;
    const cleanedId = managerIdInput.trim() || "2483950";
    setLoadingPlan(true);
    setError(null);
    try {
      const saved = await getSavedSquadPlan(cleanedId, horizon);
      setPlannerState({
        starterIds: saved.starterIds,
        captainId: saved.captainId,
        viceCaptainId: saved.viceCaptainId,
        swapCount: 0,
        transfers: saved.transfers,
      });
      setPlanStatus(
        saved.updatedAtUtc
          ? `Loaded draft from ${new Date(saved.updatedAtUtc).toLocaleTimeString()}`
          : "Loaded draft",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingPlan(false);
    }
  }, [horizon, managerIdInput, projection]);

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
    <main className="min-h-screen w-full bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex w-full max-w-none flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/90 bg-neutral-950/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              FplHorizon Squad Planner
            </h1>
            <span className="truncate text-xs text-neutral-500">
              {API_BASE_URL}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
            >
              {showRawJson ? "Hide JSON" : "Raw JSON"}
            </button>

            <div className="flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs">
              <Activity
                className={`h-3.5 w-3.5 ${health?.status === "healthy" ? "text-emerald-400" : "text-amber-400"}`}
              />
              <span>
                {health ? health.status : loading ? "connecting" : "offline"}
              </span>
            </div>
          </div>
        </header>

        <PlannerControls
          managerIdInput={managerIdInput}
          onManagerIdChange={setManagerIdInput}
          horizon={horizon}
          onSelectHorizon={(option) => {
            setHorizon(option);
            void loadPlanner(managerIdInput, option);
          }}
          loading={loading}
          savingPlan={savingPlan}
          loadingPlan={loadingPlan}
          hasProjection={Boolean(projection)}
          planStatus={planStatus}
          onRefresh={() =>
            void loadPlanner(managerIdInput, horizon, { forceRefresh: true })
          }
          onSaveDraft={() => void handleSaveDraft()}
          onLoadDraft={() => void handleLoadDraft()}
        />

        {projection && (
          <SquadMetricsStrip
            xiXp={metrics.xiXp}
            transferDeltaXp={metrics.transferDeltaXp}
            benchXp={metrics.benchXp}
            managerLabel={projection.managerName ?? projection.managerId}
          />
        )}

        {error && (
          <pre className="overflow-auto rounded-lg border border-red-800 bg-red-950/60 p-4 text-xs text-red-200">
            {error}
          </pre>
        )}

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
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
                    Pitch View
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

          <aside className="space-y-4 xl:sticky xl:top-20">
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
              <section className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3">
                <pre className="max-h-96 overflow-auto text-xs text-neutral-300">
                  {JSON.stringify(projection.raw, null, 2)}
                </pre>
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

export default App;
