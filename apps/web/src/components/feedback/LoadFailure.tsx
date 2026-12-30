"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LoadFailureProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
};

export function LoadFailure({ title = "This didn't load", message, onRetry, className }: LoadFailureProps) {
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-4 rounded-3xl bg-cream px-6 py-8", className)}>
      <div className="max-w-[62ch]">
        <h2 className="m-0 text-[27px]">{title}</h2>
        <p className="m-0 mt-2">{message}</p>
      </div>
      {onRetry ? (
        <Button type="button" variant="ink" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
