"use client";

import { cn } from "@/lib/utils";

const STEPS = [
  { id: "CART", label: "Dates" },
  { id: "UPLOAD", label: "Delivery" },
  { id: "SUCCESS", label: "Pay house" },
] as const;

type CartStep = (typeof STEPS)[number]["id"];

interface CartCheckoutStepsProps {
  step: CartStep;
}

export function CartCheckoutSteps({ step }: CartCheckoutStepsProps) {
  const currentIndex = STEPS.findIndex((entry) => entry.id === step);

  return (
    <ol className="flex items-center gap-2" aria-label="Checkout progress">
      {STEPS.map((entry, index) => {
        const isCurrent = entry.id === step;
        const isComplete = index < currentIndex;

        return (
          <li key={entry.id} className="flex min-w-0 flex-1 items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold tabular-nums",
                isCurrent && "border-primary bg-primary text-primary-foreground shadow-coral",
                !isCurrent && isComplete && "border-primary/40 bg-brand-coral-soft text-primary",
                !isCurrent && !isComplete && "border-border bg-muted text-muted-foreground"
              )}
              aria-hidden="true"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <p
              className={cn(
                "hidden min-w-0 truncate text-[11px] font-medium sm:block",
                isCurrent ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {entry.label}
            </p>
            {index < STEPS.length - 1 ? (
              <span
                className={cn("mx-1 hidden h-px flex-1 sm:block", isComplete ? "bg-primary/40" : "bg-border")}
                aria-hidden="true"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export type { CartStep };
