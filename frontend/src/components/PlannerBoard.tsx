import { useMemo } from "react";
import { ArrowLeftRight, Crown, RotateCcw, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PlayerProjection } from "@/lib/api";
import { playerKey, type PlannerState } from "@/lib/planner";

interface PlannerBoardProps {
  players: PlayerProjection[];
  state: PlannerState;
  onToggleSwap: (key: string) => void;
  onSetCaptain: (key: string) => void;
  onSetViceCaptain: (key: string) => void;
  onReset: () => void;
}

type KeyedPlayer = { player: PlayerProjection; key: string };
type PosBucket = "GKP" | "DEF" | "MID" | "FWD" | "OTHER";

function bucketPosition(pos?: string): PosBucket {
  if (!pos) return "OTHER";
  const upper = pos.trim().toUpperCase();
  if (upper === "GKP" || upper === "GK" || upper === "G") return "GKP";
  if (upper === "DEF" || upper === "D") return "DEF";
  if (upper === "MID" || upper === "M") return "MID";
  if (upper === "FWD" || upper === "F") return "FWD";
  return "OTHER";
}

export function PlannerBoard({
  players,
  state,
  onToggleSwap,
  onSetCaptain,
  onSetViceCaptain,
  onReset,
}: PlannerBoardProps) {
  const starterSet = useMemo(
    () => new Set(state.starterIds),
    [state.starterIds],
  );

  const { starters, bench, rows } = useMemo(() => {
    const keyed: KeyedPlayer[] = players.map((player, index) => ({
      player,
      key: playerKey(player, index),
    }));

    const starterItems = keyed.filter((item) => starterSet.has(item.key));
    const benchItems = keyed.filter((item) => !starterSet.has(item.key));

    const grouped: Record<PosBucket, KeyedPlayer[]> = {
      GKP: [],
      DEF: [],
      MID: [],
      FWD: [],
      OTHER: [],
    };

    for (const item of starterItems) {
      grouped[bucketPosition(item.player.position)].push(item);
    }

    const orderedRows: { label: string; items: KeyedPlayer[] }[] = [
      { label: "FWD", items: grouped.FWD },
      { label: "MID", items: grouped.MID },
      { label: "DEF", items: grouped.DEF },
      { label: "GKP", items: grouped.GKP },
    ];

    if (grouped.OTHER.length > 0) {
      orderedRows.push({ label: "XI", items: grouped.OTHER });
    }

    return {
      starters: starterItems,
      bench: benchItems,
      rows: orderedRows.filter((row) => row.items.length > 0),
    };
  }, [players, starterSet]);

  const formationText = useMemo(() => {
    const counts = { DEF: 0, MID: 0, FWD: 0 };
    for (const item of starters) {
      const b = bucketPosition(item.player.position);
      if (b === "DEF" || b === "MID" || b === "FWD") counts[b] += 1;
    }
    return `${counts.DEF}-${counts.MID}-${counts.FWD}`;
  }, [starters]);

  const renderPitchToken = (item: KeyedPlayer, isStarter: boolean) => {
    const { player, key } = item;
    const isCaptain = state.captainId === key;
    const isVice = state.viceCaptainId === key;
    const effectivePoints = isCaptain
      ? player.totalPoints * 2
      : player.totalPoints;

    return (
      <div
        key={key}
        className={`group relative flex w-full max-w-[168px] flex-col rounded-lg border px-2.5 py-2 backdrop-blur-sm transition ${
          isCaptain
            ? "border-amber-400/90 bg-neutral-950/90"
            : isVice
              ? "border-sky-400/80 bg-neutral-950/90"
              : "border-white/15 bg-neutral-950/80 hover:border-white/30"
        }`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-neutral-100">
              {player.name}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-neutral-400">
              <span>{player.team ?? "—"}</span>
              {player.price !== undefined && (
                <>
                  <span>·</span>
                  <span className="tabular-nums">
                    £{player.price.toFixed(1)}m
                  </span>
                </>
              )}
            </div>
          </div>

          <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-300">
            {effectivePoints.toFixed(1)}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-1 border-t border-white/10 pt-1.5">
          <div className="flex items-center gap-1">
            {isStarter && (
              <>
                <button
                  type="button"
                  title="Set Captain (2x)"
                  onClick={() => onSetCaptain(key)}
                  className={`flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold transition ${
                    isCaptain
                      ? "border-amber-400 bg-amber-400 text-neutral-950"
                      : "border-neutral-700 bg-neutral-900/80 text-neutral-300 hover:border-amber-400/60 hover:text-amber-200"
                  }`}
                >
                  {isCaptain ? "C" : <Crown className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  title="Set Vice-Captain"
                  onClick={() => onSetViceCaptain(key)}
                  className={`flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold transition ${
                    isVice
                      ? "border-sky-400 bg-sky-400 text-neutral-950"
                      : "border-neutral-700 bg-neutral-900/80 text-neutral-300 hover:border-sky-400/60 hover:text-sky-200"
                  }`}
                >
                  {isVice ? "VC" : <Shield className="h-3 w-3" />}
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            title={isStarter ? "Move to Bench" : "Promote to XI"}
            disabled={!isStarter && starters.length >= 11}
            onClick={() => onToggleSwap(key)}
            className="flex h-6 items-center gap-1 rounded border border-neutral-700 bg-neutral-900/80 px-1.5 text-[10px] text-neutral-200 transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span className="hidden sm:inline">
              {isStarter ? "Bench" : "XI"}
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
          <span>
            XI:{" "}
            <strong className="tabular-nums text-neutral-100">
              {starters.length}/11
            </strong>
          </span>
          <span>·</span>
          <span>
            Formation:{" "}
            <strong className="tabular-nums text-neutral-100">
              {formationText}
            </strong>
          </span>
          <span>·</span>
          <span>
            Edits:{" "}
            <strong className="tabular-nums text-neutral-100">
              {state.swapCount}
            </strong>
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          className="gap-1.5 border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Lineup
        </Button>
      </div>

      {/* Football Pitch */}
      <div className="relative overflow-hidden rounded-xl border border-emerald-900/80 bg-[#0d281e] p-4 sm:p-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 720"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        >
          <rect
            x="24"
            y="24"
            width="952"
            height="672"
            rx="10"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
          <line
            x1="24"
            y1="360"
            x2="976"
            y2="360"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
          <circle
            cx="500"
            cy="360"
            r="92"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
          <rect
            x="280"
            y="24"
            width="440"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
          <rect
            x="280"
            y="576"
            width="440"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
        </svg>

        <div className="relative z-10 flex min-h-[500px] flex-col justify-between gap-6">
          {rows.length > 0 ? (
            rows.map((row) => (
              <div key={row.label} className="space-y-2">
                <div className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200/60">
                  {row.label}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
                  {row.items.map((item) => renderPitchToken(item, true))}
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-emerald-100/70">
              No starters match the current filter.
            </div>
          )}
        </div>
      </div>

      {/* Bench */}
      <section className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3.5 sm:p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Substitutes Bench
          </h2>
          <span className="text-xs tabular-nums text-neutral-500">
            {bench.length} players
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {bench.map((item) => renderPitchToken(item, false))}
        </div>
      </section>
    </div>
  );
}
