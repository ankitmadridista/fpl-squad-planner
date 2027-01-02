import { Download, RefreshCw, Save, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

const HORIZON_OPTIONS = [3, 5, 8] as const;

interface PlannerControlsProps {
  managerIdInput: string;
  onManagerIdChange: (value: string) => void;
  horizon: number;
  onSelectHorizon: (horizon: number) => void;
  loading: boolean;
  savingPlan: boolean;
  loadingPlan: boolean;
  hasProjection: boolean;
  planStatus: string | null;
  onRefresh: () => void;
  onSaveDraft: () => void;
  onLoadDraft: () => void;
}

export function PlannerControls({
  managerIdInput,
  onManagerIdChange,
  horizon,
  onSelectHorizon,
  loading,
  savingPlan,
  loadingPlan,
  hasProjection,
  planStatus,
  onRefresh,
  onSaveDraft,
  onLoadDraft,
}: PlannerControlsProps) {
  const busy = loading || savingPlan || loadingPlan;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onRefresh();
      }}
      className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Manager ID
            <input
              type="text"
              inputMode="numeric"
              value={managerIdInput}
              onChange={(e) => onManagerIdChange(e.target.value)}
              className="h-9 w-36 rounded-md border border-neutral-700 bg-neutral-950 px-3 text-sm tabular-nums text-neutral-100 outline-none transition focus:border-emerald-500/70"
            />
          </label>

          <div className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            <span>Horizon (GWs)</span>
            <div className="flex rounded-md border border-neutral-800 bg-neutral-950 p-0.5">
              {HORIZON_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onSelectHorizon(option)}
                  className={`h-8 rounded px-3 text-xs font-semibold tabular-nums transition ${
                    horizon === option
                      ? "bg-emerald-500 text-neutral-950"
                      : "text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            disabled={busy}
            className="h-9 gap-1.5 bg-neutral-100 text-neutral-950 hover:bg-white disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            {loading ? "Loading..." : "Refresh Squad"}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={busy || !hasProjection}
            onClick={onSaveDraft}
            className="h-9 gap-1.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 hover:text-emerald-100 disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            {savingPlan ? "Saving..." : "Save Draft"}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={busy || !hasProjection}
            onClick={onLoadDraft}
            className="h-9 gap-1.5 border-neutral-700 bg-neutral-950 text-neutral-200 hover:bg-neutral-800 hover:text-white disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            {loadingPlan ? "Loading..." : "Load Draft"}
          </Button>
        </div>
      </div>

      {planStatus && (
        <p className="text-xs text-neutral-400">
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 align-middle" />
          {planStatus}
        </p>
      )}
    </form>
  );
}

interface SquadMetricsStripProps {
  xiXp: number;
  transferDeltaXp: number;
  benchXp: number;
  managerLabel: string | number;
}

export function SquadMetricsStrip({
  xiXp,
  transferDeltaXp,
  benchXp,
  managerLabel,
}: SquadMetricsStripProps) {
  const deltaTone =
    transferDeltaXp > 0
      ? "text-emerald-400"
      : transferDeltaXp < 0
        ? "text-amber-300"
        : "text-neutral-200";

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Effective XI xP
        </div>
        <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-400">
          {xiXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Transfer Delta
        </div>
        <div className={`mt-1 text-xl font-semibold tabular-nums ${deltaTone}`}>
          {transferDeltaXp >= 0 ? "+" : ""}
          {transferDeltaXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Bench xP
        </div>
        <div className="mt-1 text-xl font-semibold tabular-nums text-neutral-100">
          {benchXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Manager
        </div>
        <div className="mt-1 truncate text-xl font-semibold text-neutral-100">
          {managerLabel}
        </div>
      </div>
    </section>
  );
}
