"use client";

import { useEffect, useRef } from "react";

import { Swoosh } from "@/components/snap/art";
import { keepInStrip } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type TabOption<T extends string> = { value: T; label: string; count?: number; testId?: string };

type TabsProps<T extends string> = {
  /** Names the list below for screen readers, when it has no heading of its own. */
  heading?: boolean;
  label: string;
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Written in the display face with a hand-cut underline, for picking what a list shows. */
export function Tabs<T extends string>({ heading = false, label, options, value, onChange, className }: TabsProps<T>) {
  const strip = useRef<HTMLDivElement>(null);

  // On a phone the chosen tab can sit past the edge of the strip.
  useEffect(() => {
    const row = strip.current;
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed="true"]')?.getBoundingClientRect();
    if (!row || !chosen) return;
    const edge = row.getBoundingClientRect();
    if (chosen.left < edge.left || chosen.right > edge.right) row.scrollLeft += chosen.left - edge.left - 16;
  }, [value]);

  return (
    <>
      <div
        ref={strip}
        role="group"
        aria-label={label}
        onFocus={keepInStrip}
        className={cn("no-scrollbar scroll-px-4 font-display flex gap-x-7 overflow-x-auto text-xl", className)}
      >
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              data-testid={option.testId}
              onClick={() => onChange(option.value)}
              className={cn(
                // The tap is at least 44px wide even where the word, and its underline, are shorter.
                "relative min-h-11 shrink-0 whitespace-nowrap rounded-md border-0 bg-transparent px-0 pt-2 -outline-offset-2 before:absolute before:inset-y-0 before:left-0 before:w-full before:min-w-11",
                on ? "text-ink" : "text-muted-foreground hover:text-ink"
              )}
            >
              {option.label}
              {option.count ? `, ${option.count}` : ""}
              <Swoosh
                className={cn(
                  "origin-left transition-[scale] ease-(--ease-snap)",
                  on ? "scale-x-100 duration-300" : "scale-x-0 duration-100"
                )}
              />
            </button>
          );
        })}
      </div>
      {heading ? <h2 className="sr-only">{options.find((option) => option.value === value)?.label}</h2> : null}
    </>
  );
}
