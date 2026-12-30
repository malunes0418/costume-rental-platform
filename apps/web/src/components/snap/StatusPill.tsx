import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Tone = "act" | "wait" | "good" | "quiet" | "bad";

const TONES: Record<Tone, string> = {
  act: "bg-coral text-ink",
  wait: "bg-gold text-ink",
  good: "bg-ink text-white",
  quiet: "bg-tile text-ink",
  bad: "bg-[#fbe4e1] text-danger"
};

export function StatusPill({
  tone = "quiet",
  className,
  children
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      data-tone={tone}
      className={cn(
        "inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-bold leading-snug",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
