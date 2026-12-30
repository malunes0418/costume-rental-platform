import { Sparkle } from "@/components/snap/art";
import { cn } from "@/lib/utils";

/** Five sparkles, only ever filled from real ratings. */
export function Rating({ value, className }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span role="img" aria-label={`${Number(value.toFixed(1))} out of 5`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Sparkle key={step} className={cn("size-[18px]", step <= full ? "text-gold" : "text-tile-hover")} />
      ))}
    </span>
  );
}
