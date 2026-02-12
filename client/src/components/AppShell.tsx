import React from "react";
import { Link, useLocation } from "wouter";
import {
  Activity,
  FileText,
  History,
  Shield,
  SunMoon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

function useTheme() {
  const [theme, setTheme] = React.useState<"light" | "dark">(() => {
    const root = document.documentElement;
    return root.classList.contains("dark") ? "dark" : "light";
  });

  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [theme]);

  return {
    theme,
    toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };
}

function NavLink({
  href,
  icon: Icon,
  label,
  active,
  testId,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  active: boolean;
  testId: string;
}) {
  return (
    <Link
      href={href}
      data-testid={testId}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15",
        active
          ? "bg-foreground/5 text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground hover:bg-foreground/4",
      )}
    >
      <span
        className={cn(
          "grid h-9 w-9 place-items-center rounded-lg border transition-all duration-300",
          active
            ? "border-foreground/10 bg-background shadow-xs"
            : "border-border/60 bg-background/40 group-hover:border-border group-hover:bg-background",
        )}
      >
        <Icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-foreground/80")} />
      </span>
      <span className="truncate">{label}</span>

      {active ? (
        <span
          aria-hidden="true"
          className="absolute right-2 h-2 w-2 rounded-full bg-primary shadow-[0_0_0_6px_hsl(var(--primary)/0.14)]"
        />
      ) : null}
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { toggle, theme } = useTheme();

  const isHome = location === "/";
  const isHistory = location === "/scans" || location.startsWith("/scans/");

  return (
    <div className="app-shell min-h-screen">
      <div className="pointer-events-none absolute inset-0 bg-radial-glow" />
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />

      <header className="relative z-10 border-b border-border/60 bg-background/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="relative grid h-11 w-11 place-items-center rounded-2xl border border-border/70 bg-card shadow-sm">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-primary/12 to-transparent" />
              <Shield className="relative h-5 w-5 text-primary" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
                Website Security
              </div>
              <h1 className="text-lg sm:text-xl">
                Strength Analyzer
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-card/70 px-3 py-2 text-xs text-muted-foreground shadow-xs sm:flex">
              <Activity className="h-3.5 w-3.5 text-primary" />
              <span>Passive checks + network requests</span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={toggle}
              data-testid="theme-toggle"
              className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
            >
              <SunMoon className="h-4 w-4" />
              <span className="hidden sm:inline">{theme === "dark" ? "Dark" : "Light"}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[280px_1fr] lg:gap-8 lg:px-8 lg:py-10">
        <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-6rem)]">
          <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 shadow-premium backdrop-blur">
            <div className="absolute inset-0 -z-10">
              <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/12 blur-3xl" />
              <div className="absolute -bottom-24 -right-28 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Navigation
                </div>
                <div className="rounded-lg border border-border/60 bg-background/60 px-2 py-1 text-[11px] text-muted-foreground" style={{ fontFamily: "var(--font-mono)" }}>
                  v1
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <NavLink
                  href="/"
                  icon={FileText}
                  label="New scan"
                  active={isHome}
                  testId="nav-new-scan"
                />
                <NavLink
                  href="/scans"
                  icon={History}
                  label="History"
                  active={isHistory}
                  testId="nav-history"
                />
              </div>

              <Separator className="my-4 opacity-60" />

              <div className="rounded-xl border border-border/60 bg-background/55 p-3">
                <div className="text-sm font-semibold">Legal & ethical use</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Scan only websites you own or have explicit permission to test.
                  Results are best-effort and may vary by network conditions.
                </p>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
