import React from "react";
import { useLocation } from "wouter";
import { History, Plus, RefreshCw, Search, FileX2 } from "lucide-react";

import AppShell from "@/components/AppShell";
import ScanCard from "@/components/ScanCard";
import EmptyState from "@/components/EmptyState";

import { useScans } from "@/hooks/use-scans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

function fmtCount(n: number) {
  return new Intl.NumberFormat().format(n);
}

export default function ScansHistory() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = React.useState("");

  const scansQuery = useScans(30);

  const items = React.useMemo(() => {
    const raw = scansQuery.data ?? [];
    if (!query.trim()) return raw;
    const q = query.trim().toLowerCase();
    return raw.filter((s: any) => String(s?.targetUrl ?? "").toLowerCase().includes(q));
  }, [scansQuery.data, query]);

  return (
    <AppShell>
      <div className="stagger space-y-6 animate-in-fade">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs text-muted-foreground shadow-xs">
              <History className="h-3.5 w-3.5 text-primary" />
              <span style={{ fontFamily: "var(--font-mono)" }}>Recent scans</span>
            </div>
            <h2 className="mt-3 text-3xl sm:text-4xl">History</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Review previous scans, compare posture, and export PDF reports.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid="refresh-history"
              onClick={() => scansQuery.refetch()}
              className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
              disabled={scansQuery.isFetching}
            >
              <RefreshCw className={scansQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              Refresh
            </Button>

            <Button
              type="button"
              onClick={() => setLocation("/")}
              data-testid="new-scan"
              className="rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              <Plus className="h-4 w-4" />
              New scan
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-card/60 p-4 shadow-sm backdrop-blur md:grid-cols-[1fr_auto] md:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="history-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by URL…"
              className="h-11 rounded-xl border-2 border-border bg-background/60 pl-10 shadow-xs focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-200"
            />
          </div>
          <div
            className="text-xs text-muted-foreground md:text-right"
            style={{ fontFamily: "var(--font-mono)" }}
            data-testid="history-count"
          >
            {scansQuery.data ? `${fmtCount(items.length)} shown` : "—"}
          </div>
        </div>

        {scansQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-[108px] rounded-2xl border border-border/60 bg-card/40"
              />
            ))}
          </div>
        ) : scansQuery.error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive shadow-sm">
            <div className="font-semibold" data-testid="history-error-title">
              Failed to load history
            </div>
            <div className="mt-1 text-destructive/90" data-testid="history-error-message">
              {(scansQuery.error as any)?.message ?? "Unknown error"}
            </div>
            <div className="mt-4">
              <Button
                type="button"
                onClick={() => scansQuery.refetch()}
                data-testid="history-retry"
                className="rounded-xl bg-destructive text-destructive-foreground shadow-lg shadow-destructive/20 hover:shadow-xl hover:shadow-destructive/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                Retry
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            testId="history-empty"
            icon={<FileX2 className="h-6 w-6 text-muted-foreground" />}
            title="No scans yet"
            description="Run your first scan to generate a report with checks, findings, and recommendations."
            actionLabel="Run a new scan"
            onAction={() => setLocation("/")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {items.map((scan: any) => (
              <ScanCard key={scan?.id ?? Math.random()} scan={scan} href={`/scans/${scan?.id}`} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
