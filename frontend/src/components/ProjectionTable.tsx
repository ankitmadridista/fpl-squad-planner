import type { PlayerProjection } from "@/lib/api";

interface ProjectionTableProps {
  players: PlayerProjection[];
  horizon: number;
}

export function ProjectionTable({ players, horizon }: ProjectionTableProps) {
  const gameweeks = Array.from({ length: horizon }, (_, i) => {
    const fromData = players.flatMap((p) => p.gameweeks.map((g) => g.gameweek));
    const uniqueSorted = Array.from(new Set(fromData)).sort((a, b) => a - b);
    return uniqueSorted[i] ?? i + 1;
  });

  if (players.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-6 text-sm text-neutral-400">
        No player rows detected in the projection response. Toggle Raw JSON
        below to inspect the payload.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-neutral-800 bg-neutral-950">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-neutral-800 bg-neutral-900/70 text-xs uppercase tracking-wider text-neutral-400">
          <tr>
            <th className="px-4 py-3 font-medium">Player</th>
            <th className="px-3 py-3 font-medium">Pos</th>
            <th className="px-3 py-3 font-medium">Club</th>
            <th className="px-3 py-3 text-right font-medium">Price</th>
            {gameweeks.map((gw) => (
              <th key={gw} className="px-3 py-3 text-right font-medium">
                GW{gw}
              </th>
            ))}
            <th className="px-4 py-3 text-right font-medium">Total xP</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-800/70">
          {players.map((player) => {
            const gwMap = new Map(
              player.gameweeks.map((g) => [g.gameweek, g.points]),
            );
            return (
              <tr
                key={`${player.id}-${player.name}`}
                className="hover:bg-neutral-900/50"
              >
                <td className="px-4 py-2.5 font-medium text-neutral-100">
                  <div className="flex items-center gap-2">
                    <span>{player.name}</span>
                    {player.isCaptain && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        C
                      </span>
                    )}
                    {player.isViceCaptain && (
                      <span className="rounded bg-neutral-700 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-200">
                        VC
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-neutral-400">
                  {player.position ?? "-"}
                </td>
                <td className="px-3 py-2.5 text-neutral-400">
                  {player.team ?? "-"}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-neutral-300">
                  {player.price !== undefined
                    ? `£${player.price.toFixed(1)}`
                    : "-"}
                </td>
                {gameweeks.map((gw, idx) => {
                  const val = gwMap.get(gw) ?? player.gameweeks[idx]?.points;
                  return (
                    <td
                      key={gw}
                      className="px-3 py-2.5 text-right tabular-nums text-neutral-200"
                    >
                      {val !== undefined ? val.toFixed(1) : "-"}
                    </td>
                  );
                })}
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-emerald-400">
                  {player.totalPoints.toFixed(1)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
