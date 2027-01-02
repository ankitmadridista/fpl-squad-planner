import { useState } from "react";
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
  const keyedPlayers = players.map((player, idx) => ({
    key: playerKey(player, idx),
    player,
  }));

  const [outKey, setOutKey] = useState<string>(keyedPlayers[0]?.key ?? "");
  const [inName, setInName] = useState("");
  const [inPosition, setInPosition] = useState("MID");
  const [inPrice, setInPrice] = useState("8.0");
  const [inProjectedXp, setInProjectedXp] = useState("24.0");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const selectedOut =
      keyedPlayers.find((item) => item.key === outKey) ?? keyedPlayers[0];
    if (!selectedOut || !inName.trim()) return;

    onAddTransfer({
      outKey: selectedOut.key,
      outName: selectedOut.player.name,
      inName: inName.trim(),
      inPosition,
      inPrice: Number(inPrice) || 0,
      inProjectedXp: Number(inProjectedXp) || 0,
    });

    setInName("");
  }

  return (
    <section className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Transfer Sandbox (Local Draft)
        </h2>
        <span className="text-xs text-neutral-400">
          {transfers.length} queued
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-2.5 sm:grid-cols-6">
        <select
          value={outKey}
          onChange={(e) => setOutKey(e.target.value)}
          className="h-9 rounded-md border border-neutral-700 bg-neutral-950 px-2.5 text-xs text-neutral-100 sm:col-span-2"
        >
          {keyedPlayers.map(({ key, player }) => (
            <option key={key} value={key}>
              OUT: {player.name} ({player.totalPoints.toFixed(1)} xP)
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="IN player name"
          value={inName}
          onChange={(e) => setInName(e.target.value)}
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
          <Button type="submit" size="sm" className="h-9 shrink-0 px-2.5">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </form>

      {transfers.length > 0 && (
        <ul className="divide-y divide-neutral-800/70 rounded-md border border-neutral-800 bg-neutral-950">
          {transfers.map((t, idx) => (
            <li
              key={`${t.outKey}-${t.inName}-${idx}`}
              className="flex items-center justify-between px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 text-neutral-200">
                <span className="text-rose-300">{t.outName}</span>
                <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
                <span className="font-medium text-emerald-300">
                  {t.inName} ({t.inPosition}, £{t.inPrice.toFixed(1)}m,{" "}
                  {t.inProjectedXp.toFixed(1)} xP)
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
          ))}
        </ul>
      )}
    </section>
  );
}
