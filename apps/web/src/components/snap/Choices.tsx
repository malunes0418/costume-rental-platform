"use client";

import { cn } from "@/lib/utils";

type ChoicesProps<T extends string> = {
  label: string;
  hideLabel?: boolean;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  onInk?: boolean;
  className?: string;
};

/** A question with a few short answers, each a pill. */
export function Choices<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  disabled = false,
  onInk = false,
  className
}: ChoicesProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap items-center gap-x-3.5 gap-y-2", className)}>
      {hideLabel ? null : <span className="font-semibold">{label}</span>}
      <span className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => (on ? undefined : onChange(option.value))}
              className={cn(
                "min-h-11 rounded-full border-0 px-[18px] font-semibold disabled:opacity-60",
                on
                  ? onInk
                    ? "bg-gold text-ink"
                    : "bg-ink text-white"
                  : onInk
                    ? "bg-ink-soft text-white"
                    : "bg-tile text-ink hover:enabled:bg-tile-hover"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </span>
    </div>
  );
}
