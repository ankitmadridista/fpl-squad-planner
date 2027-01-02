import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ShieldAlert,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ValidationIssue } from "@/lib/rulesValidator";

interface RulesBannerProps {
  issues: ValidationIssue[];
  gameweeks: number[];
  selectedGw: number | "ALL";
  onSelectGw: (gw: number | "ALL") => void;
  onExportSummary: () => string;
}

export function RulesBanner({
  issues,
  gameweeks,
  selectedGw,
  onSelectGw,
  onExportSummary,
}: RulesBannerProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = onExportSummary();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Scoring GW
          </span>
          <div className="flex flex-wrap rounded-md border border-neutral-800 bg-neutral-950 p-0.5">
            <button
              type="button"
              onClick={() => onSelectGw("ALL")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                selectedGw === "ALL"
                  ? "bg-emerald-500 text-neutral-950"
                  : "text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
              }`}
            >
              Horizon
            </button>
            {gameweeks.map((gw) => (
              <button
                key={gw}
                type="button"
                onClick={() => onSelectGw(gw)}
                className={`rounded px-2.5 py-1 text-xs font-medium tabular-nums transition ${
                  selectedGw === gw
                    ? "bg-emerald-500 text-neutral-950"
                    : "text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
                }`}
              >
                GW{gw}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopy()}
          className="h-8 gap-1.5 border-neutral-700 bg-neutral-950 text-xs text-neutral-200 hover:bg-neutral-800 hover:text-white"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? "Copied Draft" : "Copy Draft JSON"}
        </Button>
      </div>

      {issues.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Lineup valid: 11 starters, active captaincy, club limits, and bank
            within bounds.
          </span>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {issues.map((issue) => (
            <li
              key={issue.id}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                issue.severity === "error"
                  ? "border-red-900/80 bg-red-950/50 text-red-200"
                  : "border-amber-900/80 bg-amber-950/40 text-amber-200"
              }`}
            >
              {issue.severity === "error" ? (
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              )}
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
