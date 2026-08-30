"use client";

import { cn } from "@/lib/utils";

const ACTS = [
  { id: "CART", step: 1, label: "Dates" },
  { id: "UPLOAD", step: 2, label: "Delivery" },
  { id: "SUCCESS", step: 3, label: "Pay house" }
] as const;

interface CartWorkflowActsProps {
  currentStep: number;
}

export function CartWorkflowActs({ currentStep }: CartWorkflowActsProps) {
  return (
    <ol className="workflow-act-track" aria-label="Checkout workflow">
      {ACTS.map(({ id, step, label }, index) => {
        const isCurrent = currentStep === step;
        const isComplete = currentStep > step;
        const isLast = index === ACTS.length - 1;

        return (
          <li
            key={id}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "workflow-act-step flex flex-1 flex-col gap-2 px-4 py-4 first:pl-0 last:pr-0 sm:px-5",
              !isLast && "workflow-act-step--connected"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums",
                  isCurrent && "border-primary bg-primary text-primary-foreground shadow-coral",
                  !isCurrent && isComplete && "border-primary/40 bg-brand-coral-soft text-primary",
                  !isCurrent && !isComplete && "border-border bg-muted text-muted-foreground"
                )}
                aria-hidden="true"
              >
                {String(step).padStart(2, "0")}
              </span>
              <p
                className={cn(
                  "truncate text-xs font-medium",
                  isCurrent && "text-foreground",
                  !isCurrent && "text-muted-foreground"
                )}
              >
                {label}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
