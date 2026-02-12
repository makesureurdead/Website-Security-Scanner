import React from "react";
import type { ScanSeverity } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function SeverityBadge({ severity }: { severity: ScanSeverity }) {
  const styles: Record<ScanSeverity, string> = {
    info: "bg-foreground/6 text-foreground border-border/70",
    low: "bg-primary/12 text-primary border-primary/20",
    medium: "bg-accent/14 text-foreground border-accent/25",
    high: "bg-destructive/14 text-destructive border-destructive/25",
  };

  const label: Record<ScanSeverity, string> = {
    info: "Info",
    low: "Low",
    medium: "Medium",
    high: "High",
  };

  return (
    <Badge
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        styles[severity],
      )}
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {label[severity]}
    </Badge>
  );
}
