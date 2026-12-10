import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function GallerySilhouette() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="costume-stage costume-stage-frame relative aspect-[2/3] w-full lg:aspect-auto lg:h-[min(70vh,38rem)]">
        <div className="costume-loading-shimmer absolute inset-0 opacity-40" />
        <div className="costume-stage-spotlight absolute inset-0" />
        <Skeleton className="absolute right-3 top-3 size-10 rounded-full bg-secondary/80" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="costume-loading-shimmer aspect-[3/4] w-16 shrink-0 rounded-md sm:w-[4.5rem]"
          />
        ))}
      </div>
    </div>
  );
}

function DateFieldSilhouette() {
  return (
    <div className="space-y-1.5">
      <Skeleton className="h-3 w-10 rounded-md" />
      <Skeleton className="h-11 w-full rounded-md" />
    </div>
  );
}

function FormSilhouette({ className, showActions = true }: { className?: string; showActions?: boolean }) {
  return (
    <aside
      className={cn("xl:sticky xl:top-[calc(var(--navbar-height)+1.25rem)] xl:self-start", className)}
      aria-hidden="true"
    >
      <div className="space-y-6 xl:border-l xl:border-border/70 xl:pl-8">
        <Skeleton className="h-3 w-36 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-[88%] max-w-sm rounded-md md:h-8" />
          <Skeleton className="h-4 w-56 max-w-full rounded-md" />
        </div>
        <div>
          <Skeleton className="h-[1.875rem] w-28 rounded-md md:h-[2.125rem]" />
          <Skeleton className="mt-1 h-4 w-24 rounded-md" />
          <Skeleton className="mt-2 h-4 w-full max-w-xs rounded-md" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DateFieldSilhouette />
          <DateFieldSilhouette />
        </div>
        {showActions ? (
          <div className="grid gap-2.5 pt-1">
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function ActSectionSilhouette({
  titleWidth,
  subtitle = false,
  children
}: {
  titleWidth: string;
  subtitle?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4" aria-hidden="true">
      <div>
        <Skeleton className={cn("h-6 rounded-md", titleWidth)} />
        {subtitle ? <Skeleton className="mt-1 h-4 w-56 max-w-full rounded-md" /> : null}
      </div>
      {children}
    </section>
  );
}

function DetailsSilhouette() {
  return (
    <ActSectionSilhouette titleWidth="w-24" subtitle>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="border-t border-border pt-3">
            <Skeleton className="h-3 w-16 rounded-md" />
            <Skeleton className="mt-1 h-5 w-28 max-w-full rounded-md" />
          </div>
        ))}
      </dl>
    </ActSectionSilhouette>
  );
}

function ReviewsSilhouette() {
  return (
    <ActSectionSilhouette titleWidth="w-28" subtitle>
      <div className="space-y-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="flex items-baseline gap-2">
              <Skeleton className="h-8 w-12 rounded-md" />
              <Skeleton className="h-4 w-28 rounded-md" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 shrink-0 rounded-md" />
                  <Skeleton className="h-1.5 flex-1 rounded-full" />
                  <Skeleton className="h-4 w-6 shrink-0 rounded-md" />
                </div>
              ))}
            </div>
            <Skeleton className="h-4 w-48 max-w-full rounded-md" />
          </div>

          <div className="divide-y divide-border border-t border-border">
            {Array.from({ length: 2 }, (_, index) => (
              <article key={index} className="py-5 first:pt-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Skeleton className="h-4 w-28 rounded-md" />
                      <Skeleton className="h-3.5 w-20 rounded-md" />
                    </div>
                    <Skeleton className="h-3 w-24 rounded-md" />
                    <Skeleton className="h-4 w-full max-w-prose rounded-md" />
                    <Skeleton className="h-4 w-4/5 max-w-md rounded-md" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </ActSectionSilhouette>
  );
}

function MobileActionBarSilhouette() {
  return (
    <div
      className="costume-mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden"
      aria-hidden="true"
    >
      <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-6 w-20 rounded-md" />
          <Skeleton className="h-3 w-16 rounded-md" />
        </div>
        <Skeleton className="h-11 w-28 shrink-0 rounded-md" />
        <Skeleton className="h-11 w-24 shrink-0 rounded-md" />
      </div>
    </div>
  );
}

export function CostumeDetailLoadingStage() {
  return (
    <div
      className="costume-detail-shell marketplace-shell flex flex-1 flex-col"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading costume details"
    >
      <div className="marketplace-content pb-24 lg:pb-12">
        <nav aria-hidden="true" className="mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="size-3 rounded-sm" />
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="size-3 rounded-sm" />
            <Skeleton className="h-4 w-32 max-w-[40vw] rounded-md" />
          </div>
        </nav>

        <div className="mx-auto grid w-full max-w-5xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-8 xl:gap-10">
          <div className="min-w-0 space-y-6">
            <GallerySilhouette />
            <FormSilhouette className="lg:hidden" showActions={false} />
          </div>
          <FormSilhouette className="login-ticket-panel hidden lg:block" />
        </div>
        <div className="mt-8 space-y-8">
          <ActSectionSilhouette titleWidth="w-56">
            <div className="max-w-prose space-y-2">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-4/5 rounded-md" />
            </div>
          </ActSectionSilhouette>
          <DetailsSilhouette />
          <ReviewsSilhouette />
        </div>
      </div>

      <MobileActionBarSilhouette />
    </div>
  );
}
