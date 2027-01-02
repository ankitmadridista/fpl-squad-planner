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

type KeyedPlayer = {
  player: PlayerProjection;
  key: string;
  squadIndex: number;
};

type PosBucket = "GKP" | "DEF" | "MID" | "FWD";

function bucketPosition(
  pos: string | undefined,
  fallbackIndex: number,
): PosBucket {
  if (pos) {
    const upper = pos.trim().toUpperCase();
    if (upper === "GKP" || upper === "GK" || upper === "G") return "GKP";
    if (upper === "DEF" || upper === "D") return "DEF";
    if (upper === "MID" || upper === "M") return "MID";
    if (upper === "FWD" || upper === "F") return "FWD";
  }

  // Fallback for projections that omit position metadata: match standard FPL 11-slot order
  if (fallbackIndex === 0) return "GKP";
  if (fallbackIndex <= 3) return "DEF";
  if (fallbackIndex <= 8) return "MID";
  return "FWD";
}

function kitColors(bucket: PosBucket) {
  switch (bucket) {
    case "GKP":
      return {
        shirt: "fill-amber-400/20 stroke-amber-300/80",
        text: "text-amber-200",
        tag: "GKP",
      };
    case "DEF":
      return {
        shirt: "fill-sky-400/20 stroke-sky-300/80",
        text: "text-sky-200",
        tag: "DEF",
      };
    case "MID":
      return {
        shirt: "fill-emerald-400/20 stroke-emerald-300/80",
        text: "text-emerald-200",
        tag: "MID",
      };
    case "FWD":
      return {
        shirt: "fill-rose-400/20 stroke-rose-300/80",
        text: "text-rose-200",
        tag: "FWD",
      };
  }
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

  const { starters, bench, pitchRows } = useMemo(() => {
    const keyed: KeyedPlayer[] = players.map((player, index) => ({
      player,
      key: playerKey(player, index),
      squadIndex: index,
    }));

    const starterItems = keyed.filter((item) => starterSet.has(item.key));
    const benchItems = keyed.filter((item) => !starterSet.has(item.key));

    const grouped: Record<PosBucket, KeyedPlayer[]> = {
      FWD: [],
      MID: [],
      DEF: [],
      GKP: [],
    };

    starterItems.forEach((item, idx) => {
      const bucket = bucketPosition(
        item.player.position,
        starterItems.length === 11 ? idx : item.squadIndex,
      );
      grouped[bucket].push(item);
    });

    // FPL pitch order: FWD at top -> MID -> DEF -> GKP in the goal box at bottom
    const ordered: {
      bucket: PosBucket;
      label: string;
      items: KeyedPlayer[];
    }[] = [
      { bucket: "FWD", label: "Forwards", items: grouped.FWD },
      { bucket: "MID", label: "Midfielders", items: grouped.MID },
      { bucket: "DEF", label: "Defenders", items: grouped.DEF },
      { bucket: "GKP", label: "Goalkeeper", items: grouped.GKP },
    ];

    return {
      starters: starterItems,
      bench: benchItems,
      pitchRows: ordered.filter((row) => row.items.length > 0),
    };
  }, [players, starterSet]);

  const formationText = useMemo(() => {
    const counts = { DEF: 0, MID: 0, FWD: 0 };
    starters.forEach((item, idx) => {
      const bucket = bucketPosition(
        item.player.position,
        starters.length === 11 ? idx : item.squadIndex,
      );
      if (bucket !== "GKP") counts[bucket] += 1;
    });
    return `${counts.DEF}-${counts.MID}-${counts.FWD}`;
  }, [starters]);

  const renderKitToken = (
    item: KeyedPlayer,
    isStarter: boolean,
    rowIndex?: number,
  ) => {
    const { player, key, squadIndex } = item;
    const bucket = bucketPosition(
      player.position,
      isStarter && starters.length === 11
        ? (rowIndex ?? squadIndex)
        : squadIndex,
    );
    const colors = kitColors(bucket);
    const isCaptain = state.captainId === key;
    const isVice = state.viceCaptainId === key;
    const effectivePoints = isCaptain
      ? player.totalPoints * 2
      : player.totalPoints;

    return (
      <div
        key={key}
        className="group relative flex w-31 flex-col items-center sm:w-36"
      >
        {/* Shirt / Kit Badge */}
        <div className="relative flex items-center justify-center">
          <svg
            viewBox="0 0 64 56"
            className="h-12 w-14 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            aria-hidden="true"
          >
            <path
              d="M19 6 L26 4 L32 9 L38 4 L45 6 L58 16 L51 26 L45 22 L45 52 L19 52 L19 22 L13 26 L6 16 Z"
              className={colors.shirt}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>

          {isStarter && (
            <button
              type="button"
              title="Set Captain (2x)"
              onClick={() => onSetCaptain(key)}
              className={`absolute -top-1 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full border px-1 text-[10px] font-bold transition ${
                isCaptain
                  ? "border-amber-300 bg-amber-400 text-neutral-950"
                  : "border-neutral-700 bg-neutral-950/90 text-neutral-400 opacity-80 hover:border-amber-400 hover:text-amber-200 group-hover:opacity-100"
              }`}
            >
              {isCaptain ? "C" : <Crown className="h-2.5 w-2.5" />}
            </button>
          )}

          {isStarter && (
            <button
              type="button"
              title="Set Vice-Captain"
              onClick={() => onSetViceCaptain(key)}
              className={`absolute -top-1 -left-2 flex h-5 min-w-5 items-center justify-center rounded-full border px-1 text-[10px] font-bold transition ${
                isVice
                  ? "border-sky-300 bg-sky-400 text-neutral-950"
                  : "border-neutral-700 bg-neutral-950/90 text-neutral-400 opacity-80 hover:border-sky-400 hover:text-sky-200 group-hover:opacity-100"
              }`}
            >
              {isVice ? "V" : <Shield className="h-2.5 w-2.5" />}
            </button>
          )}
        </div>

        {/* FPL Nameplate + xP Pill */}
        <div
          className={`-mt-1 w-full overflow-hidden rounded-md border text-center shadow-md backdrop-blur-sm ${
            isCaptain
              ? "border-amber-400/90 bg-neutral-950/95"
              : isVice
                ? "border-sky-400/80 bg-neutral-950/95"
                : "border-white/15 bg-neutral-950/90"
          }`}
        >
          <div className="truncate px-2 py-1 text-[11px] font-semibold text-neutral-100">
            {player.name}
          </div>
          <div className="flex items-center justify-between border-t border-white/10 bg-neutral-900/90 px-2 py-0.5 text-[10px] tabular-nums">
            <span className={`font-medium ${colors.text}`}>
              {player.position ?? colors.tag}
            </span>
            <span className="font-semibold text-emerald-300">
              {effectivePoints.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Compact Swap Action */}
        <button
          type="button"
          title={isStarter ? "Move to Bench" : "Promote to XI"}
          disabled={!isStarter && starters.length >= 11}
          onClick={() => onToggleSwap(key)}
          className="mt-1 inline-flex items-center gap-1 rounded border border-white/15 bg-neutral-950/85 px-1.5 py-0.5 text-[10px] text-neutral-300 transition hover:border-emerald-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowLeftRight className="h-2.5 w-2.5" />
          {isStarter ? "Bench" : "XI"}
        </button>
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

      {/* FPL-inspired Pitch (FWD top -> MID -> DEF -> GKP bottom) */}
      <div
        className="relative overflow-hidden rounded-2xl border border-emerald-800/70 bg-[#0b261c] p-4 sm:p-6"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, rgba(16,185,129,0.06) 0px, rgba(16,185,129,0.06) 56px, rgba(0,0,0,0.12) 56px, rgba(0,0,0,0.12) 112px)",
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 760"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        >
          <rect
            x="20"
            y="20"
            width="960"
            height="720"
            rx="12"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="3"
          />
          <line
            x1="20"
            y1="380"
            x2="980"
            y2="380"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
          <circle
            cx="500"
            cy="380"
            r="96"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
          {/* Top penalty area (Attacking) */}
          <rect
            x="270"
            y="20"
            width="460"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
          {/* Bottom penalty area (Goalkeeper) */}
          <rect
            x="270"
            y="620"
            width="460"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
          <rect
            x="390"
            y="680"
            width="220"
            height="60"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
        </svg>

        <div className="relative z-10 flex min-h-140 flex-col justify-between gap-7">
          {pitchRows.length > 0 ? (
            pitchRows.map((row, rowIdx) => (
              <div
                key={row.bucket}
                className={`flex flex-wrap items-end justify-center gap-3 sm:gap-5 ${
                  row.bucket === "GKP" ? "pt-2" : ""
                }`}
              >
                {row.items.map((item) => renderKitToken(item, true, rowIdx))}
              </div>
            ))
          ) : (
            <div className="flex flex-1 items-center justify-center text-xs text-emerald-100/70">
              No starters match the current filter.
            </div>
          )}
        </div>
      </div>

      {/* FPL Substitutes Bench */}
      <section className="rounded-2xl border border-neutral-800 bg-neutral-900/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Substitutes Bench
          </h2>
          <span className="text-xs tabular-nums text-neutral-500">
            {bench.length} subs
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {bench.map((item) => (
            <div key={item.key} className="flex justify-center">
              {renderKitToken(item, false)}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
