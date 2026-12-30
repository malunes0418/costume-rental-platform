import type { Trip } from "@/lib/wearDate";
import { chipDay, nearDay, shortDay } from "@/lib/wearDate";
import { cn } from "@/lib/utils";

type DateTrioProps = {
  trip: Trip & { wearUntil?: string };
  /** On the near-black pay panel. */
  onInk?: boolean;
  /** "Sat 23", "Sat 23 Jan", or "Tomorrow". */
  wording?: "short" | "chip" | "near";
  /** The step that is happening now is the gold one. */
  active?: keyof Trip;
  className?: string;
};

const STEPS = [
  { key: "arrives", label: "Arrives" },
  { key: "wear", label: "Wear it" },
  { key: "sendBack", label: "Send back" }
] as const;

/** The whole rental in three chips. */
export function DateTrio({ trip, onInk = false, wording = "chip", active = "wear", className }: DateTrioProps) {
  const say = wording === "short" ? shortDay : wording === "near" ? nearDay : chipDay;

  return (
    <dl className={cn("m-0 grid grid-cols-3 gap-1.5", className)}>
      {STEPS.map(({ key, label }) => (
        <div
          key={key}
          className={cn(
            "min-w-0 rounded-xl px-3 py-2.5",
            key === active ? "bg-gold text-ink" : onInk ? "bg-ink-soft text-white" : "bg-tile text-ink"
          )}
        >
          <dt className="text-sm">{label}</dt>
          <dd className="font-display m-0 text-[17px] leading-tight sm:text-xl">
            {say(trip[key])}
            {key === "wear" && trip.wearUntil && trip.wearUntil !== trip.wear ? (
              <span className="block text-sm">to {say(trip.wearUntil)}</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
