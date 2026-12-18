"use client";

import { Button } from "@/components/ui/button";

type LoadFailureProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function LoadFailure({
  title = "Could not load this",
  message,
  onRetry,
}: LoadFailureProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card px-6 py-10"
    >
      <div className="max-w-[62ch] space-y-2">
        <p className="font-display text-2xl font-semibold text-foreground">{title}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
      </div>
      {onRetry ? (
        <Button type="button" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
