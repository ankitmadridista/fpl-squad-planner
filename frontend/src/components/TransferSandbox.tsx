import { useMemo, useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PlayerProjection } from "@/lib/api";
import { playerKey, type PlannedTransfer } from "@/lib/planner";

interface TransferSandboxProps {
  players: PlayerProjection[];
  transfers: PlannedTransfer[];
  onAddTransfer: (transfer: PlannedTransfer) => void;
  onRemoveTransfer: (index: number) => void;
}

export function TransferSandbox({
  players,
  transfers,
  onAddTransfer,
  onRemoveTransfer,
}: TransferSandboxProps) {
  const keyedPlayers = useMemo(
    () =>
      players.map((player, idx) => ({
        key: playerKey(player, idx),
        player,
      })),
    [players],
  );

  const usedOutKeys = useMemo(
    () => new Set(transfers.map((t) => t.outKey)),
    [transfers],
  );

  const availableOutPlayers = useMemo(
    () => keyedPlayers.filter((item) => !usedOutKeys.has(item.key)),
    [keyedPlayers, usedOutKeys],
  );

  const [outKey, setOutKey] = useState<string>("");
  const [inName, setInName] = useState("");
  const [inPosition, setInPosition] = useState("MID");
  const [inPrice, setInPrice] = useState("8.0");
  const [inProjectedXp, setInProjectedXp] = useState("24.0");
  const [formError, setFormError] = useState<string | null>(null);

  const activeOut =
    availableOutPlayers.find((item) => item.key === outKey) ??
    availableOutPlayers[0] ??
    null;

  function handleOutChange(nextKey: string) {
    setOutKey(nextKey);
    const match = keyedPlayers.find((item) => item.key === nextKey);
    if (match?.player.position) {
      setInPosition(match.player.position);
    }
    setFormError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOut) {
      setFormError("All squad players already have queued transfers.");
      return;
    }

    const trimmedName = inName.trim();
    if (!trimmedName) {
      setFormError("Enter an incoming player name.");
      return;
    }

    const parsedPrice = Number(inPrice);
    const parsedXp = Number(inProjectedXp);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError("Enter a valid non-negative price.");
      return;
    }

    if (!Number.isFinite(parsedXp)) {
      setFormError("Enter a valid projected xP.");
      return;
    }

    onAddTransfer({
      outKey: activeOut.key,
      outName: activeOut.player.name,
      inName: trimmedName,
      inPosition,
      inPrice: parsedPrice,
      inProjectedXp: parsedXp,
    });

    setInName("");
    setOutKey("");
    setFormError(null);
  }

  const outXpByKey = useMemo(() => {
    const map = new Map<string, number>();
    keyedPlayers.forEach(({ key, player }) => map.set(key, player.totalPoints));
    return map;
  }, [keyedPlayers]);

  return (
    <section className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Transfer Sandbox
        </h2>
        <span className="text-xs text-neutral-400">
          {transfers.length} queued
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-2.5 sm:grid-cols-6">
        <select
          value={activeOut?.key ?? ""}
          onChange={(e) => handleOutChange(e.target.value)}
          disabled={availableOutPlayers.length === 0}
          className="h-9 rounded-md border border-neutral-700 bg-neutral-950 px-2.5 text-xs text-neutral-100 disabled:opacity-50 sm:col-span-2"
        >
          {keyedPlayers.map(({ key, player }) => {
            const alreadyQueued = usedOutKeys.has(key);
            return (
              <option key={key} value={key} disabled={alreadyQueued}>
                OUT: {player.name} ({player.totalPoints.toFixed(1)} xP)
                {alreadyQueued ? " — queued" : ""}
              </option>
            );
          })}
        </select>

        <input
          type="text"
          placeholder="IN player name"
          value={inName}
          onChange={(e) => {
            setInName(e.target.value);
            if (formError) setFormError(null);
          }}
          className="h-9 rounded-md border border-neutral-700 bg-neutral-950 px-2.5 text-xs text-neutral-100"
        />

        <select
          value={inPosition}
          onChange={(e) => setInPosition(e.target.value)}
          className="h-9 rounded-md border border-neutral-700 bg-neutral-950 px-2 text-xs text-neutral-100"
        >
          <option value="GKP">GKP</option>
          <option value="DEF">DEF</option>
          <option value="MID">MID</option>
          <option value="FWD">FWD</option>
        </select>

        <input
          type="number"
          step="0.1"
          min="0"
          placeholder="Price"
          value={inPrice}
          onChange={(e) => setInPrice(e.target.value)}
          className="h-9 rounded-md border border-neutral-700 bg-neutral-950 px-2.5 text-xs text-neutral-100"
        />

        <div className="flex gap-1.5">
          <input
            type="number"
            step="0.1"
            placeholder="xP"
            value={inProjectedXp}
            onChange={(e) => setInProjectedXp(e.target.value)}
            className="h-9 w-full rounded-md border border-neutral-700 bg-neutral-950 px-2 text-xs text-neutral-100"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!activeOut}
            className="h-9 shrink-0 px-2.5"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </form>

      {formError && <p className="text-xs text-rose-300">{formError}</p>}

      {transfers.length > 0 && (
        <ul className="divide-y divide-neutral-800/70 rounded-md border border-neutral-800 bg-neutral-950">
          {transfers.map((t, idx) => {
            const outXp = outXpByKey.get(t.outKey) ?? 0;
            const delta = t.inProjectedXp - outXp;
            return (
              <li
                key={`${t.outKey}-${t.inName}-${idx}`}
                className="flex items-center justify-between px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-neutral-200">
                  <span className="text-rose-300">{t.outName}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
                  <span className="font-medium text-emerald-300">
                    {t.inName} ({t.inPosition}, £{t.inPrice.toFixed(1)}m,{" "}
                    {t.inProjectedXp.toFixed(1)} xP)
                  </span>
                  <span
                    className={`tabular-nums ${
                      delta >= 0 ? "text-sky-300" : "text-amber-300"
                    }`}
                  >
                    {delta >= 0 ? "+" : ""}
                    {delta.toFixed(1)} ΔxP
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveTransfer(idx)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
