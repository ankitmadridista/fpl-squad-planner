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

export function PlannerBoard({
  players,
  state,
  onToggleSwap,
  onSetCaptain,
  onSetViceCaptain,
  onReset,
}: PlannerBoardProps) {
  const starterSet = new Set(state.starterIds);

  const keyed = players.map((player, index) => ({
    player,
    key: playerKey(player, index),
  }));

  const starters = keyed.filter((item) => starterSet.has(item.key));
  const bench = keyed.filter((item) => !starterSet.has(item.key));

  const renderCard = (
    item: { player: PlayerProjection; key: string },
    isStarter: boolean,
  ) => {
    const { player, key } = item;
    const isCaptain = state.captainId === key;
    const isVice = state.viceCaptainId === key;
    const effectivePoints = isCaptain
      ? player.totalPoints * 2
      : player.totalPoints;

    return (
      <div
        key={key}
        className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3.5 py-2.5"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-neutral-100">
              {player.name}
            </span>
            <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-300">
              {player.position ?? "N/A"}
            </span>
            {player.team && (
              <span className="text-xs text-neutral-400">{player.team}</span>
            )}
          </div>
          <div className="mt-0.5 text-xs tabular-nums text-neutral-400">
            {player.price !== undefined
              ? `£${player.price.toFixed(1)}m · `
              : ""}
            Base {player.totalPoints.toFixed(1)} xP
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-sm font-semibold tabular-nums text-emerald-400">
            {effectivePoints.toFixed(1)}
          </span>

          {isStarter && (
            <>
              <button
                type="button"
                title="Set Captain"
                onClick={() => onSetCaptain(key)}
                className={`rounded border p-1.5 ${
                  isCaptain
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "border-neutral-700 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Set Vice-Captain"
                onClick={() => onSetViceCaptain(key)}
                className={`rounded border p-1.5 ${
                  isVice
                    ? "border-sky-400 bg-sky-500/20 text-sky-300"
                    : "border-neutral-700 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            title={isStarter ? "Move to Bench" : "Promote to XI"}
            disabled={!isStarter && starters.length >= 11}
            onClick={() => onToggleSwap(key)}
            className="rounded border border-neutral-700 p-1.5 text-neutral-300 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-neutral-400">
          XI count:{" "}
          <span className="font-semibold text-neutral-100">
            {starters.length}/11
          </span>{" "}
          · Edits:{" "}
          <span className="font-semibold text-neutral-100">
            {state.swapCount}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Lineup
        </Button>
      </div>

      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Starting XI
        </h2>
        <div className="grid gap-2 md:grid-cols-2">
          {starters.map((item) => renderCard(item, true))}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Substitutes Bench
        </h2>
        <div className="grid gap-2 md:grid-cols-2">
          {bench.map((item) => renderCard(item, false))}
        </div>
      </section>
    </div>
  );
}
