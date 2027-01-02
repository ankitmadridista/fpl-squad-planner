import { AlertTriangle, CheckCircle2, Copy, ShieldAlert } from "lucide-react";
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
    <section className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 text-neutral-400">Scoring GW:</span>
          <button
            type="button"
            onClick={() => onSelectGw("ALL")}
            className={`rounded-md border px-2.5 py-1 font-medium ${
              selectedGw === "ALL"
                ? "border-neutral-200 bg-neutral-100 text-neutral-950"
                : "border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            Horizon
          </button>
          {gameweeks.map((gw) => (
            <button
              key={gw}
              type="button"
              onClick={() => onSelectGw(gw)}
              className={`rounded-md border px-2.5 py-1 font-medium ${
                selectedGw === gw
                  ? "border-neutral-200 bg-neutral-100 text-neutral-950"
                  : "border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              GW{gw}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopy()}
          className="gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          {copied ? "Copied Draft" : "Copy Draft JSON"}
        </Button>
      </div>

      {issues.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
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
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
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
