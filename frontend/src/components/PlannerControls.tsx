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
      className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900/50 p-4"
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-xs text-neutral-400">
          Manager ID
          <input
            type="text"
            value={managerIdInput}
            onChange={(e) => onManagerIdChange(e.target.value)}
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
                onClick={() => onSelectHorizon(option)}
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

        <Button type="submit" disabled={busy} className="h-9 gap-1.5">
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
          className="h-9 gap-1.5"
        >
          <Save className="h-4 w-4" />
          {savingPlan ? "Saving..." : "Save Draft"}
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={busy || !hasProjection}
          onClick={onLoadDraft}
          className="h-9 gap-1.5"
        >
          <Download className="h-4 w-4" />
          {loadingPlan ? "Loading..." : "Load Draft"}
        </Button>
      </div>

      {planStatus && <p className="text-xs text-neutral-400">{planStatus}</p>}
    </form>
  );
}
