import { Link } from "wouter";
import { ShieldX } from "lucide-react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AppShell>
      <div className="animate-in-fade">
        <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-10 text-center shadow-premium backdrop-blur">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-border/70 bg-background/60 shadow-sm">
            <ShieldX className="h-6 w-6 text-muted-foreground" />
          </div>
          <h2 className="mt-5 text-2xl">Page not found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            The route you requested doesn’t exist. Use the navigation to continue.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/" data-testid="404-home-link">
              <Button
                type="button"
                className="rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                New scan
              </Button>
            </Link>
            <Link href="/scans" data-testid="404-history-link">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl border-border/70 bg-card/70 shadow-xs hover:bg-card hover:shadow-sm transition-all duration-300"
              >
                History
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
