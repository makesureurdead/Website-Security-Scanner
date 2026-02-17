import React from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { api } from "@shared/routes";
import { Shield, ArrowRight, Link as LinkIcon, AlertTriangle } from "lucide-react";

import AppShell from "@/components/AppShell";
import RiskMeter from "@/components/RiskMeter";
import { MetricCard } from "@/components/MetricCard";
import { TermsModal } from "@/components/TermsModal";

import { useCreateScan } from "@/hooks/use-scans";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const formSchema = api.scans.create.input;

export default function NewScan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createScan = useCreateScan();

  const [targetUrl, setTargetUrl] = React.useState<string>("https://example.com");
  const [touched, setTouched] = React.useState(false);

  const parsed = React.useMemo(() => {
    return formSchema.safeParse({ targetUrl });
  }, [targetUrl]);

  const error =
    touched && !parsed.success
      ? parsed.error.issues?.[0]?.message ?? "Invalid URL"
      : null;

  const onStart = async () => {
    setTouched(true);
    const validated = formSchema.safeParse({ targetUrl });
    if (!validated.success) {
      toast({
        title: "Check the URL",
        description: validated.error.issues?.[0]?.message ?? "Invalid input",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await createScan.mutateAsync(validated.data);
      toast({
        title: "Scan complete",
        description: `Score ${result.score}/100 (${result.level}).`,
      });
      setLocation(`/scans/${result.scan.id}`);
    } catch (e: any) {
      toast({
        title: "Scan failed",
        description: e?.message ?? "Unable to start scan",
        variant: "destructive",
      });
    }
  };

  const isPending = createScan.isPending;

  return (
    <AppShell>
      <TermsModal />
      <div className="relative">
        <div className="stagger space-y-6 animate-in-fade">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs text-muted-foreground shadow-xs">
                <Shield className="h-3.5 w-3.5 text-primary" />
                <span style={{ fontFamily: "var(--font-mono)" }}>
                  Passive checks • Security headers • SSL • DNS • Ports
                </span>
              </div>
              <h2 className="mt-3 text-3xl sm:text-4xl">
                Run a new security scan
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Analyze HTTPS posture, exposed services, headers, basic web app
                weaknesses, and hygiene signals. Results include actionable
                recommendations and a PDF report.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                data-testid="go-history"
                onClick={() => setLocation("/scans")}
                className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
              >
                View history
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <MetricCard
              title="Method"
              value={<span style={{ fontFamily: "var(--font-mono)" }}>Best-effort</span>}
              subtitle="Depends on network conditions"
              testId="metric-method"
            />
            <MetricCard
              title="Coverage"
              value={<span style={{ fontFamily: "var(--font-mono)" }}>7 checks</span>}
              subtitle="Scored equally"
              testId="metric-coverage"
            />
            <MetricCard
              title="Output"
              value={<span style={{ fontFamily: "var(--font-mono)" }}>Report + PDF</span>}
              subtitle="Shareable artifact"
              testId="metric-output"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <Card className="relative overflow-hidden rounded-2xl border-border/70 bg-card/70 p-6 shadow-premium backdrop-blur">
              <div className="absolute inset-0 -z-10">
                <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/12 blur-3xl" />
                <div className="absolute -bottom-28 -right-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Target
                  </div>
                  <h3 className="mt-2 text-xl">Website URL</h3>
                </div>
                <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-background/55 px-3 py-2 text-xs text-muted-foreground shadow-xs sm:flex">
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span style={{ fontFamily: "var(--font-mono)" }}>http(s) only</span>
                </div>
              </div>

              <div className="mt-5">
                <Input
                  data-testid="target-url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="https://your-domain.com"
                  className="h-12 rounded-xl border-2 border-border bg-background/60 text-base shadow-xs focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-200"
                  inputMode="url"
                />
                {error ? (
                  <div
                    className="mt-2 flex items-start gap-2 text-sm text-destructive"
                    data-testid="url-error"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4" />
                    <span>{error}</span>
                  </div>
                ) : null}
              </div>

              <Separator className="my-6 opacity-60" />

              <div className="rounded-xl border border-border/70 bg-background/55 p-4">
                <div className="text-sm font-semibold">Disclaimer</div>
                <p
                  className="mt-1 text-sm leading-relaxed text-muted-foreground"
                  data-testid="disclaimer"
                >
                  Scan only websites you own or have explicit permission to test.
                  This tool performs mostly passive checks and may initiate network
                  requests.
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
                  Endpoint: {api.scans.create.path}
                </div>

                <Button
                  type="button"
                  onClick={onStart}
                  disabled={isPending}
                  data-testid="start-scan"
                  className="h-12 rounded-xl px-6 font-semibold bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none transition-all duration-200"
                >
                  {isPending ? "Scanning…" : "Start scan"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>

            <div className="space-y-6">
              <RiskMeter
                score={createScan.data?.score ?? 0}
                label="Last scan score"
                testId="last-score-meter"
              />

              <Card className="relative overflow-hidden rounded-2xl border-border/70 bg-card/70 p-6 shadow-sm backdrop-blur">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  What gets checked
                </div>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  {[
                    "SSL / HTTPS validity",
                    "Open ports & services (where available)",
                    "HTTP security headers",
                    "Common vulnerabilities & exposures",
                    "Malware & blacklist signals (best-effort)",
                    "DNS and server configuration",
                    "Basic web application flaws",
                  ].map((t, i) => (
                    <li
                      key={t}
                      className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/50 p-3 shadow-xs"
                      style={{ animationDelay: `${80 + i * 60}ms` }}
                      data-testid={`check-item-${i}`}
                    >
                      <span className="mt-0.5 h-2 w-2 rounded-full bg-primary shadow-[0_0_0_6px_hsl(var(--primary)/0.12)]" />
                      <span className="leading-relaxed">{t}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
