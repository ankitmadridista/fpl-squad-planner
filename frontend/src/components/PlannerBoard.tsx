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

function parseExplicitPosition(pos?: string): PosBucket | null {
  if (!pos) return null;
  const upper = pos.trim().toUpperCase();
  if (upper === "GKP" || upper === "GK" || upper === "G" || upper === "1") {
    return "GKP";
  }
  if (upper === "DEF" || upper === "D" || upper === "2") {
    return "DEF";
  }
  if (upper === "MID" || upper === "M" || upper === "3") {
    return "MID";
  }
  if (upper === "FWD" || upper === "F" || upper === "4") {
    return "FWD";
  }
  return null;
}

function inferFallbackBucket(slotIndex: number): PosBucket {
  if (slotIndex === 0) return "GKP";
  if (slotIndex <= 3) return "DEF";
  if (slotIndex <= 8) return "MID";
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

  const {
    starters,
    bench,
    gkpRow,
    defRow,
    midRow,
    fwdRow,
    overflowStarters,
    formationText,
  } = useMemo(() => {
    const keyed: KeyedPlayer[] = players.map((player, index) => ({
      player,
      key: playerKey(player, index),
      squadIndex: index,
    }));

    const starterItems = keyed.filter((item) => starterSet.has(item.key));
    const benchItems = keyed.filter((item) => !starterSet.has(item.key));

    const buckets: Record<PosBucket, KeyedPlayer[]> = {
      GKP: [],
      DEF: [],
      MID: [],
      FWD: [],
    };

    const unassigned: { item: KeyedPlayer; slot: number }[] = [];
    starterItems.forEach((item, slot) => {
      const explicit = parseExplicitPosition(item.player.position);
      if (explicit) {
        buckets[explicit].push(item);
      } else {
        unassigned.push({ item, slot });
      }
    });

    // Fill missing positions without clobbering explicit ones
    for (const { item, slot } of unassigned) {
      const guess = inferFallbackBucket(slot);
      if (guess === "GKP" && buckets.GKP.length < 1) {
        buckets.GKP.push(item);
      } else if (guess === "DEF" && buckets.DEF.length < 5) {
        buckets.DEF.push(item);
      } else if (guess === "MID" && buckets.MID.length < 5) {
        buckets.MID.push(item);
      } else if (buckets.FWD.length < 5) {
        buckets.FWD.push(item);
      } else {
        buckets.MID.push(item);
      }
    }

    // Enforce top-down FPL caps: 1 GKP in goalpost, max 5 DEF, max 5 MID, max 5 FWD
    const gkp = buckets.GKP.slice(0, 1);
    const def = buckets.DEF.slice(0, 5);
    const mid = buckets.MID.slice(0, 5);
    const fwd = buckets.FWD.slice(0, 5);

    const placedKeys = new Set(
      [...gkp, ...def, ...mid, ...fwd].map((item) => item.key),
    );
    const overflow = starterItems.filter((item) => !placedKeys.has(item.key));

    return {
      starters: starterItems,
      bench: benchItems,
      gkpRow: gkp,
      defRow: def,
      midRow: mid,
      fwdRow: fwd,
      overflowStarters: overflow,
      formationText: `${def.length}-${mid.length}-${fwd.length}`,
    };
  }, [players, starterSet]);

  const renderKitToken = (
    item: KeyedPlayer,
    bucket: PosBucket,
    isStarter: boolean,
  ) => {
    const { player, key } = item;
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
              {parseExplicitPosition(player.position) ?? colors.tag}
            </span>
            <span className="font-semibold text-emerald-300">
              {effectivePoints.toFixed(1)}
            </span>
          </div>
        </div>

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

      {/* Top-down Pitch: Goalpost (1 GKP) -> DEF (max 5) -> MID (max 5) -> FWD (max 5) */}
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
          {/* Goalpost frame at top */}
          <rect
            x="390"
            y="8"
            width="220"
            height="24"
            rx="3"
            fill="none"
            stroke="#fde68a"
            strokeWidth="3"
          />
          <rect
            x="270"
            y="20"
            width="460"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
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
          <rect
            x="270"
            y="620"
            width="460"
            height="120"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2.5"
          />
        </svg>

        <div className="relative z-10 flex min-h-140 flex-col justify-between gap-7">
          {/* Row 1: Goalpost (1 GKP) */}
          <div className="space-y-1.5">
            <div className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200/80">
              Goalpost · GKP ({gkpRow.length}/1)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {gkpRow.map((item) => renderKitToken(item, "GKP", true))}
            </div>
          </div>

          {/* Row 2: Defenders (max 5) */}
          <div className="space-y-1.5">
            <div className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200/75">
              Defenders ({defRow.length}/5)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {defRow.map((item) => renderKitToken(item, "DEF", true))}
            </div>
          </div>

          {/* Row 3: Midfielders (max 5) */}
          <div className="space-y-1.5">
            <div className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200/75">
              Midfielders ({midRow.length}/5)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {midRow.map((item) => renderKitToken(item, "MID", true))}
            </div>
          </div>

          {/* Row 4: Forwards (max 5) */}
          <div className="space-y-1.5">
            <div className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-200/75">
              Forwards ({fwdRow.length}/5)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {fwdRow.map((item) => renderKitToken(item, "FWD", true))}
            </div>
          </div>

          {overflowStarters.length > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-neutral-950/85 p-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Unplaced Starters (row cap exceeded)
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {overflowStarters.map((item) =>
                  renderKitToken(
                    item,
                    parseExplicitPosition(item.player.position) ?? "MID",
                    true,
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Substitutes Bench */}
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
              {renderKitToken(
                item,
                parseExplicitPosition(item.player.position) ?? "MID",
                false,
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
