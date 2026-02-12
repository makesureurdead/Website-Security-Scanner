import React from "react";
import { cn } from "@/lib/utils";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function toneForScore(score: number): "bad" | "warn" | "good" {
  if (score <= 40) return "bad";
  if (score <= 70) return "warn";
  return "good";
}

export default function RiskMeter({
  score,
  label,
  compact,
  testId,
}: {
  score: number;
  label?: string;
  compact?: boolean;
  testId?: string;
}) {
  const s = clamp(score, 0, 100);
  const tone = toneForScore(s);

  const bar =
    tone === "good"
      ? "from-primary via-primary/90 to-primary/60"
      : tone === "warn"
        ? "from-accent via-accent/90 to-accent/60"
        : "from-destructive via-destructive/90 to-destructive/60";

  const ring =
    tone === "good"
      ? "ring-primary/20"
      : tone === "warn"
        ? "ring-accent/20"
        : "ring-destructive/20";

  return (
    <div
      data-testid={testId}
      className={cn(
        "relative rounded-2xl border border-border/70 bg-background/50 p-4 shadow-xs",
        compact ? "p-3" : "p-4",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label ?? "Security score"}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <div className="text-2xl font-semibold tracking-tight">
              <span data-testid="score">{s}</span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "grid h-11 w-11 place-items-center rounded-2xl bg-card/60 shadow-sm ring-8",
            ring,
          )}
        >
          <div
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              tone === "good"
                ? "bg-primary"
                : tone === "warn"
                  ? "bg-accent"
                  : "bg-destructive",
            )}
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="h-2.5 overflow-hidden rounded-full bg-foreground/8">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out",
              bar,
            )}
            style={{ width: `${s}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
          <span>0</span>
          <span>40</span>
          <span>70</span>
          <span>100</span>
        </div>
      </div>
    </div>
  );
}
