import React from "react";
import { Link } from "wouter";
import { Calendar, ChevronRight, Globe, ShieldCheck, ShieldX } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScanListItem = any;

function fmtDate(value: any) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ScanCard({
  scan,
  href,
}: {
  scan: ScanListItem;
  href: string;
}) {
  const score = typeof scan?.score === "number" ? scan.score : undefined;
  const level = typeof scan?.level === "string" ? scan.level : undefined;

  const tone =
    level === "Strong"
      ? "from-primary/14"
      : level === "Average"
        ? "from-accent/16"
        : "from-destructive/14";

  return (
    <Link
      href={href}
      data-testid={`scan-row-${scan?.id ?? "unknown"}`}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur",
        "transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:border-border",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b to-transparent", tone)} />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/50 px-2 py-1" style={{ fontFamily: "var(--font-mono)" }}>
              <Calendar className="h-3.5 w-3.5" />
              {fmtDate(scan?.createdAt)}
            </span>
            {level ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-semibold",
                  level === "Strong"
                    ? "border-primary/20 bg-primary/10 text-primary"
                    : level === "Average"
                      ? "border-accent/25 bg-accent/12 text-foreground"
                      : "border-destructive/25 bg-destructive/10 text-destructive",
                )}
                data-testid={`scan-level-${scan?.id ?? "unknown"}`}
                style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}
              >
                {level === "Strong" ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <ShieldX className="h-3.5 w-3.5" />
                )}
                <span data-testid="level">{level}</span>
              </span>
            ) : null}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            <div className="truncate text-base font-semibold" data-testid={`scan-url-${scan?.id ?? "unknown"}`}>
              {scan?.targetUrl ?? "Unknown target"}
            </div>
          </div>

          <div className="mt-2 text-sm text-muted-foreground">
            {typeof score === "number" ? (
              <span>
                Score{" "}
                <span
                  className="font-semibold text-foreground"
                  data-testid={`scan-score-${scan?.id ?? "unknown"}`}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {score}
                </span>
                /100
              </span>
            ) : (
              <span>Open report to view score</span>
            )}
          </div>
        </div>

        <div className="shrink-0">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-border/70 bg-background/55 shadow-xs transition-all duration-300 group-hover:bg-background group-hover:shadow-sm">
            <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-foreground" />
          </div>
        </div>
      </div>
    </Link>
  );
}
