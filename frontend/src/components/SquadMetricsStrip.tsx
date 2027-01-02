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
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
        <div className="text-xs text-neutral-400">Effective XI xP</div>
        <div className="mt-1 text-lg font-semibold tabular-nums text-emerald-400">
          {xiXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
        <div className="text-xs text-neutral-400">Transfer Delta</div>
        <div className="mt-1 text-lg font-semibold tabular-nums text-sky-300">
          {transferDeltaXp >= 0 ? "+" : ""}
          {transferDeltaXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
        <div className="text-xs text-neutral-400">Bench xP</div>
        <div className="mt-1 text-lg font-semibold tabular-nums">
          {benchXp.toFixed(1)}
        </div>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3.5">
        <div className="text-xs text-neutral-400">Manager</div>
        <div className="mt-1 text-lg font-semibold tabular-nums">
          {managerLabel}
        </div>
      </div>
    </section>
  );
}
