"use client";

import Link from "next/link";
import { ArrowRightIcon, HeartIcon } from "@radix-ui/react-icons";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CURATION_STEPS = [
  { step: 1, label: "Browse", detail: "Find a costume in the catalog" },
  { step: 2, label: "Save", detail: "Heart it to keep it here" },
  { step: 3, label: "Reserve", detail: "Pick dates when you are ready" }
] as const;

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

interface WishlistSidebarProps {
  savedCount: number;
}

export function WishlistSidebar({ savedCount }: WishlistSidebarProps) {
  return (
    <div className="panel-card sticky top-24 overflow-hidden shadow-coral-hover">
      <div className="border-b border-border px-6 py-5 sm:px-7">
        <h2 className="text-lg font-semibold text-foreground">
          {savedCount > 0 ? "Ready when you are" : "Build your shortlist"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {savedCount > 0
            ? "Open a saved costume to check dates, then add it to your cart."
            : "Heart costumes as you browse. They stay here until you reserve."}
        </p>
      </div>

      <div className="flex flex-col gap-6 p-6 sm:p-7">
        <ol className="space-y-3" aria-label="How wishlist works">
          {CURATION_STEPS.map(({ step, label, detail }) => (
            <li key={step} className="flex items-start gap-3 rounded-lg border border-border/70 bg-muted/20 px-4 py-3">
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-brand-coral-soft text-[11px] font-bold tabular-nums text-primary"
                aria-hidden="true"
              >
                {step}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <Link href="/" className={cn(buttonVariants({ size: "lg" }), "h-11 w-full hover-snap", actionLabelClass)}>
          Browse costumes
          <ArrowRightIcon data-icon="inline-end" className="size-3.5" />
        </Link>

        {savedCount > 0 ? (
          <div className="space-y-3 border-t border-border pt-6">
            <div className="flex items-center gap-2 text-primary">
              <HeartIcon className="size-3.5" aria-hidden="true" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em]">Next step</p>
            </div>
            <p className="text-sm text-muted-foreground">
              Found the one? Open a costume, pick your dates, and finish checkout from{" "}
              <span className="font-medium text-foreground">Reservations</span>.
            </p>
            <Link
              href="/reservations"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 w-full px-5", actionLabelClass)}
            >
              Go to reservations
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border py-6 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Tip</p>
            <p className="mt-2 px-4 text-sm text-muted-foreground">
              Use list view to compare metadata side by side before you reserve.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
