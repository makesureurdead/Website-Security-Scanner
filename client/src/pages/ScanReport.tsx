import React from "react";
import { useLocation, useParams } from "wouter";
import {
  ArrowLeft,
  Download,
  FileWarning,
  Filter,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Table2,
} from "lucide-react";

import AppShell from "@/components/AppShell";
import RiskMeter from "@/components/RiskMeter";
import SeverityBadge from "@/components/SeverityBadge";
import EmptyState from "@/components/EmptyState";
import { MetricCard } from "@/components/MetricCard";

import { useDownloadScanPdf, useScan } from "@/hooks/use-scans";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

function toId(value: any) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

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

function levelTone(level: "Poor" | "Average" | "Strong") {
  if (level === "Strong") return "good";
  if (level === "Average") return "warn";
  return "bad";
}

export default function ScanReport() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const id = toId(params?.id);
  const scanQuery = useScan(id ?? -1);
  const pdf = useDownloadScanPdf();

  const [severityFilter, setSeverityFilter] = React.useState<"all" | "high" | "medium" | "low" | "info">("all");

  const summary = scanQuery.data ?? null;

  const findings = React.useMemo(() => {
    const list = summary?.findings ?? [];
    if (severityFilter === "all") return list;
    return list.filter((f: any) => f?.severity === severityFilter);
  }, [summary?.findings, severityFilter]);

  const findingsBySeverity = React.useMemo(() => {
    const grouped: Record<string, any[]> = { high: [], medium: [], low: [], info: [] };
    for (const f of findings) {
      const s = String(f?.severity ?? "info");
      if (!grouped[s]) grouped[s] = [];
      grouped[s].push(f);
    }
    return grouped;
  }, [findings]);

  const onDownloadPdf = async () => {
    if (!id) return;
    try {
      const { blob, filename } = await pdf.mutateAsync({ id });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast({ title: "PDF downloaded", description: filename });
    } catch (e: any) {
      toast({
        title: "Download failed",
        description: e?.message ?? "Unable to download PDF",
        variant: "destructive",
      });
    }
  };

  if (id === null) {
    return (
      <AppShell>
        <EmptyState
          testId="report-invalid"
          icon={<FileWarning className="h-6 w-6 text-muted-foreground" />}
          title="Invalid scan id"
          description="The report link is malformed. Return to history and choose a scan."
          actionLabel="Go to history"
          onAction={() => setLocation("/scans")}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="stagger space-y-6 animate-in-fade">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/scans")}
              data-testid="back-history"
              className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <h2 className="mt-4 text-3xl sm:text-4xl">Scan report</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Detailed results, findings by severity, and a downloadable PDF artifact.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => scanQuery.refetch()}
              data-testid="report-refresh"
              disabled={scanQuery.isFetching}
              className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
            >
              <RefreshCw className={scanQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              Refresh
            </Button>

            <Button
              type="button"
              onClick={onDownloadPdf}
              data-testid="download-pdf"
              disabled={pdf.isPending || !summary}
              className="rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none transition-all duration-200"
            >
              <Download className={pdf.isPending ? "h-4 w-4 animate-in-fade" : "h-4 w-4"} />
              {pdf.isPending ? "Preparing…" : "Download PDF"}
            </Button>
          </div>
        </div>

        {scanQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-36 rounded-2xl" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </div>
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        ) : scanQuery.error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive shadow-sm">
            <div className="font-semibold" data-testid="report-error-title">
              Failed to load report
            </div>
            <div className="mt-1" data-testid="report-error-message">
              {(scanQuery.error as any)?.message ?? "Unknown error"}
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                type="button"
                onClick={() => scanQuery.refetch()}
                data-testid="report-retry"
                className="rounded-xl bg-destructive text-destructive-foreground shadow-lg shadow-destructive/20 hover:shadow-xl hover:shadow-destructive/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                Retry
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation("/scans")}
                data-testid="report-go-history"
                className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
              >
                History
              </Button>
            </div>
          </div>
        ) : !summary ? (
          <EmptyState
            testId="report-notfound"
            icon={<ShieldX className="h-6 w-6 text-muted-foreground" />}
            title="Report not found"
            description="This scan may have been removed, or the link is no longer valid."
            actionLabel="Back to history"
            onAction={() => setLocation("/scans")}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <Card className="relative overflow-hidden rounded-2xl border-border/70 bg-card/70 p-6 shadow-premium backdrop-blur">
                <div className="absolute inset-0 -z-10">
                  <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
                  <div className="absolute -bottom-28 -right-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
                </div>

                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Target
                    </div>
                    <div
                      className="mt-2 truncate text-xl font-semibold"
                      data-testid="report-target-url"
                    >
                      {summary.scan.targetUrl}
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      <span style={{ fontFamily: "var(--font-mono)" }} data-testid="report-created-at">
                        {fmtDate(summary.scan.createdAt)}
                      </span>
                      <span className="mx-2 text-muted-foreground/60">•</span>
                      <span style={{ fontFamily: "var(--font-mono)" }} data-testid="report-scan-id">
                        ID {summary.scan.id}
                      </span>
                    </div>
                  </div>

                  <div className="w-full md:w-[320px]">
                    <RiskMeter
                      score={summary.score}
                      label="Overall"
                      testId="report-score-meter"
                    />
                  </div>
                </div>

                <Separator className="my-6 opacity-60" />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <MetricCard
                    title="Level"
                    value={
                      <span data-testid="report-level" style={{ fontFamily: "var(--font-mono)" }}>
                        {summary.level}
                      </span>
                    }
                    tone={levelTone(summary.level)}
                    subtitle={
                      summary.level === "Strong"
                        ? "Solid baseline posture"
                        : summary.level === "Average"
                          ? "Some improvements recommended"
                          : "High risk; prioritize fixes"
                    }
                    testId="metric-level"
                    right={
                      summary.level === "Strong" ? (
                        <ShieldCheck className="h-5 w-5 text-primary" />
                      ) : summary.level === "Average" ? (
                        <ShieldAlert className="h-5 w-5 text-accent" />
                      ) : (
                        <ShieldX className="h-5 w-5 text-destructive" />
                      )
                    }
                  />
                  <MetricCard
                    title="Checks"
                    value={<span style={{ fontFamily: "var(--font-mono)" }}>{summary.checks.length}</span>}
                    subtitle="Scored equally"
                    testId="metric-checks"
                  />
                  <MetricCard
                    title="Findings"
                    value={<span style={{ fontFamily: "var(--font-mono)" }}>{summary.findings.length}</span>}
                    subtitle="Grouped by severity"
                    testId="metric-findings"
                  />
                </div>
              </Card>

              <Card className="rounded-2xl border-border/70 bg-card/70 p-6 shadow-sm backdrop-blur">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Filter findings
                    </div>
                    <h3 className="mt-2 text-xl">Severity</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Focus remediation on the highest-risk items first.
                    </p>
                  </div>
                  <div className="grid h-11 w-11 place-items-center rounded-2xl border border-border/70 bg-background/55 shadow-xs">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>

                <div className="mt-5">
                  <Tabs
                    value={severityFilter}
                    onValueChange={(v: any) => setSeverityFilter(v)}
                  >
                    <TabsList className="grid w-full grid-cols-5 rounded-xl bg-background/55 p-1">
                      <TabsTrigger value="all" data-testid="sev-all" className="rounded-lg">
                        All
                      </TabsTrigger>
                      <TabsTrigger value="high" data-testid="sev-high" className="rounded-lg">
                        High
                      </TabsTrigger>
                      <TabsTrigger value="medium" data-testid="sev-medium" className="rounded-lg">
                        Med
                      </TabsTrigger>
                      <TabsTrigger value="low" data-testid="sev-low" className="rounded-lg">
                        Low
                      </TabsTrigger>
                      <TabsTrigger value="info" data-testid="sev-info" className="rounded-lg">
                        Info
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value={severityFilter} className="mt-4">
                      <div className="rounded-xl border border-border/70 bg-background/50 p-4">
                        <div className="text-sm font-semibold">Showing</div>
                        <div
                          className="mt-1 text-sm text-muted-foreground"
                          data-testid="findings-count"
                        >
                          {findings.length} finding(s)
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </Card>
            </div>

            <Card className="rounded-2xl border-border/70 bg-card/70 p-6 shadow-sm backdrop-blur">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Checklist
                  </div>
                  <h3 className="mt-2 text-xl">Security checks</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Each check contributes equally to the final score.
                  </p>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-border/70 bg-background/55 shadow-xs">
                  <Table2 className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-xl border border-border/70 bg-background/40">
                <Table data-testid="checks-table">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[44%]">Check</TableHead>
                      <TableHead className="w-[10%]">Result</TableHead>
                      <TableHead className="w-[10%]">Score</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.checks.map((c: any) => (
                      <TableRow key={c.id} className="transition-colors">
                        <TableCell className="font-semibold" data-testid={`check-title-${c.id}`}>
                          {c.title}
                          <div className="mt-1 text-[11px] text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
                            {c.key}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={
                              c.passed
                                ? "inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary"
                                : "inline-flex items-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/10 px-2 py-1 text-[11px] font-semibold text-destructive"
                            }
                            style={{ fontFamily: "var(--font-mono)" }}
                            data-testid={`check-passed-${c.id}`}
                          >
                            {c.passed ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldX className="h-3.5 w-3.5" />}
                            {c.passed ? "Pass" : "Fail"}
                          </span>
                        </TableCell>
                        <TableCell data-testid={`check-score-${c.id}`} style={{ fontFamily: "var(--font-mono)" }}>
                          {c.score}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground" data-testid={`check-details-${c.id}`}>
                          {c.details}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>

            <Card className="rounded-2xl border-border/70 bg-card/70 p-6 shadow-sm backdrop-blur">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Findings
                  </div>
                  <h3 className="mt-2 text-xl">Issues & recommendations</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Grouped by severity with practical next steps.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-6" data-testid="findings">
                {(["high", "medium", "low", "info"] as const).map((sev) => {
                  const group = findingsBySeverity[sev] ?? [];
                  if (group.length === 0) return null;

                  return (
                    <section key={sev} className="rounded-2xl border border-border/70 bg-background/40 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <SeverityBadge severity={sev as any} />
                          <div className="text-sm font-semibold">
                            {sev.charAt(0).toUpperCase() + sev.slice(1)} severity
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
                          {group.length} item(s)
                        </div>
                      </div>

                      <div className="mt-4 space-y-3">
                        {group.map((f: any) => (
                          <div
                            key={f.id}
                            className="rounded-xl border border-border/70 bg-card/60 p-4 shadow-xs transition-all duration-300 hover:shadow-sm"
                            data-testid={`finding-${f.id}`}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <div className="text-base font-semibold" data-testid={`finding-title-${f.id}`}>
                                  {f.title}
                                </div>
                                <div className="mt-1 text-sm leading-relaxed text-muted-foreground" data-testid={`finding-description-${f.id}`}>
                                  {f.description}
                                </div>
                              </div>
                            </div>

                            <Separator className="my-3 opacity-60" />

                            <div className="text-sm">
                              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Recommendation
                              </div>
                              <div className="mt-1 text-sm leading-relaxed text-foreground/90" data-testid={`finding-recommendation-${f.id}`}>
                                {f.recommendation}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}

                {findings.length === 0 ? (
                  <div className="rounded-2xl border border-border/70 bg-background/40 p-10 text-center">
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-border/70 bg-card/70 shadow-xs">
                      <ShieldCheck className="h-6 w-6 text-primary" />
                    </div>
                    <div className="mt-5 text-lg font-semibold">No findings in this filter</div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Try switching severity tabs to review all items.
                    </p>
                  </div>
                ) : null}
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
