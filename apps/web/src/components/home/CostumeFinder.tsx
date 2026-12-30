"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BROWSE_ALL_HREF } from "@/lib/browseView";
import { cn } from "@/lib/utils";
import { earliestWearDate, formatWearDate, fromIsoDay, toIsoDay } from "@/lib/wearDate";

type FinderValues = { q?: string; size?: string; wear?: string };

interface CostumeFinderProps {
  sizes: string[];
  initial?: FinderValues;
  /** Current results query. Kept on submit, so searching again does not drop filters. */
  currentParams?: string;
  className?: string;
}

const CONTROL =
  "h-8 w-full border-0 bg-transparent p-0 text-left text-lg font-bold text-foreground outline-none placeholder:text-foreground";

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-xl px-4 py-2.5 focus-within:bg-muted focus-within:outline-2 focus-within:outline-ring",
        className
      )}
    >
      {children}
      <span className="order-first text-sm text-muted-foreground" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

export function CostumeFinder({ sizes, initial = {}, currentParams = "", className }: CostumeFinderProps) {
  const router = useRouter();
  const [q, setQ] = useState(initial.q ?? "");
  const [size, setSize] = useState(initial.size ?? "");
  const [wear, setWear] = useState(initial.wear ?? "");
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => setQ(initial.q ?? ""), [initial.q]);
  useEffect(() => setSize(initial.size ?? ""), [initial.size]);
  useEffect(() => setWear(initial.wear ?? ""), [initial.wear]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams(currentParams);
    for (const [key, value] of Object.entries({ q: q.trim(), size, wear })) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    const query = params.toString();
    router.push(query ? `/?${query}` : BROWSE_ALL_HREF);
  }

  // A stored size can be missing from the current facets, for example after a search.
  const sizeOptions = size && !sizes.includes(size) ? [size, ...sizes] : sizes;

  return (
    <form
      onSubmit={submit}
      role="search"
      aria-label="Find a costume"
      className={cn(
        "mx-auto grid w-full max-w-[1120px] grid-cols-2 gap-1 rounded-2xl bg-card p-2 lg:grid-cols-[2fr_1fr_1.4fr_auto]",
        className
      )}
    >
      <Field label="Who do you want to be?" className="col-span-2 lg:col-span-1">
        <input
          className={CONTROL}
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Any character"
          aria-label="Who do you want to be?"
          autoComplete="off"
        />
      </Field>
      <Field label="Your size">
        <select
          className={cn(CONTROL, "-ml-1 cursor-pointer")}
          value={size}
          onChange={(event) => setSize(event.target.value)}
          aria-label="Your size"
        >
          <option value="">Any size</option>
          {sizeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Day you’ll wear it">
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(CONTROL, "cursor-pointer")}
              aria-label={`Day you’ll wear it: ${wear ? formatWearDate(wear) : "Any day"}`}
            >
              {wear ? formatWearDate(wear, "short") : "Any day"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="start">
            <Calendar
              mode="single"
              selected={wear ? fromIsoDay(wear) : undefined}
              defaultMonth={wear ? fromIsoDay(wear) : undefined}
              disabled={(date) => toIsoDay(date) < earliestWearDate(new Date())}
              onSelect={(date) => {
                setWear(date ? toIsoDay(date) : "");
                setCalendarOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </Field>
      <Button type="submit" className="h-auto min-h-14 rounded-xl px-7 text-base font-bold col-span-2 lg:col-span-1">
        Show what’s free
      </Button>
    </form>
  );
}
