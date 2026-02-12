import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  testId,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-10 text-center shadow-sm backdrop-blur",
      )}
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-border/70 bg-background/60 shadow-sm">
        {icon}
      </div>
      <h3 className="mt-5 text-xl">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>

      {actionLabel && onAction ? (
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            onClick={onAction}
            className="rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            data-testid="empty-action"
          >
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
