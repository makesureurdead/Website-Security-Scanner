import React from "react";
import { cn } from "@/lib/utils";

export function MetricCard({
  title,
  value,
  subtitle,
  tone = "neutral",
  right,
  testId,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad";
  right?: React.ReactNode;
  testId?: string;
}) {
  const toneStyles: Record<string, string> = {
    neutral: "from-foreground/6 via-foreground/0 to-transparent",
    good: "from-primary/18 via-primary/0 to-transparent",
    warn: "from-accent/18 via-accent/0 to-transparent",
    bad: "from-destructive/18 via-destructive/0 to-transparent",
  };

  return (
    <section
      data-testid={testId}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur",
        "transition-all duration-300 hover:shadow-md hover:border-border",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b", toneStyles[tone])} />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {title}
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
          {subtitle ? (
            <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>
          ) : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </section>
  );
}
