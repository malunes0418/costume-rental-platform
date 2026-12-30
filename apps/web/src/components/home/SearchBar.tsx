"use client";

import { useEffect, useId, useState, type FormEvent } from "react";

import { WearCalendar } from "@/components/snap/WearCalendar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { wordyDay, type IsoDay } from "@/lib/wearDate";

export type SearchChange = { q?: string; wear?: IsoDay; size?: string };

type SearchBarProps = {
  q: string;
  wear: IsoDay;
  size: string;
  sizes: readonly string[];
  onChange: (change: SearchChange) => void;
  /** Scrolls to the results. */
  onFind: () => void;
};

const segment =
  "min-w-0 rounded-[34px] border-0 bg-transparent px-5 py-2 text-left text-[17px] text-white hover:bg-ink-soft -outline-offset-2";

function SizePicker({ size, sizes, onPick }: { size: string; sizes: readonly string[]; onPick: (size: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Your size">
      {["", ...sizes].map((option) => (
        <button
          key={option || "any"}
          type="button"
          aria-pressed={option === size}
          onClick={() => onPick(option)}
          className={cn(
            "h-[50px] min-w-[50px] rounded-full border-0 px-3.5 font-bold",
            option === size ? "bg-ink text-white" : "bg-tile text-ink hover:bg-tile-hover"
          )}
        >
          {option || "Any"}
        </button>
      ))}
    </div>
  );
}

export function SearchBar({ q, wear, size, sizes, onChange, onFind }: SearchBarProps) {
  // The phone and wide layouts both render this bar, so a fixed id would be on the page twice.
  const id = useId();
  const [text, setText] = useState(q);
  const [lastQ, setLastQ] = useState(q);
  const [open, setOpen] = useState<"" | "day" | "size" | "sheet">("");

  // The address bar wins when it changes under us (back button, a cleared filter).
  if (q !== lastQ) {
    setLastQ(q);
    setText(q);
  }

  useEffect(() => {
    if (text.trim() === q) return;
    const timer = window.setTimeout(() => onChange({ q: text.trim() }), 450);
    return () => window.clearTimeout(timer);
  }, [text, q, onChange]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() !== q) onChange({ q: text.trim() });
    setOpen("");
    onFind();
  }

  const nameField = (fieldId: string, className?: string) => (
    <input
      id={fieldId}
      type="search"
      name="q"
      autoComplete="off"
      enterKeyHint="search"
      value={text}
      onChange={(event) => setText(event.target.value)}
      placeholder="Try Spider-Man or witch"
      className={className}
    />
  );
  const heading = "block text-[13px] font-bold text-gold";
  const sizeText = size || "Any size";

  return (
    <div className="relative z-10">
      <button
        type="button"
        onClick={() => setOpen("sheet")}
        className="block w-full rounded-[32px] border-0 bg-ink px-6 py-2.5 text-left text-white md:hidden"
      >
        <strong className="block text-sm leading-snug text-gold">{q ? "You want to be" : "Who do you want to be?"}</strong>
        <span className="block truncate">
          {q ? `${q}, ` : ""}
          {wordyDay(wear)}, {size ? `size ${size}` : "any size"}
        </span>
      </button>

      <form
        role="search"
        onSubmit={submit}
        className="hidden grid-cols-[1.5fr_1.2fr_.8fr_auto] items-center rounded-[42px] bg-ink p-2 md:grid"
      >
        <label htmlFor={`${id}-wide`} className={cn(segment, "cursor-text focus-within:bg-ink-soft has-focus-visible:outline-3 has-focus-visible:outline-white")}>
          <span className={heading}>Who do you want to be?</span>
          {nameField(
            `${id}-wide`,
            "w-full border-0 bg-transparent p-0 text-[17px] text-white outline-none placeholder:text-on-ink [&::-webkit-search-cancel-button]:hidden"
          )}
        </label>
        <Popover open={open === "day"} onOpenChange={(next) => setOpen(next ? "day" : "")}>
          <PopoverTrigger className={segment}>
            <span className={heading}>For when?</span>
            {wordyDay(wear)}
          </PopoverTrigger>
          <PopoverContent sideOffset={14} aria-label="Pick the day" className="w-[370px]">
            <WearCalendar
              value={wear}
              onPick={(day) => {
                onChange({ wear: day });
                setOpen("");
              }}
            />
            <p className="m-0 mt-2.5 text-pretty text-[15px]">It arrives the day before and goes back the day after.</p>
          </PopoverContent>
        </Popover>
        <Popover open={open === "size"} onOpenChange={(next) => setOpen(next ? "size" : "")}>
          <PopoverTrigger className={segment}>
            <span className={heading}>Your size</span>
            {sizeText}
          </PopoverTrigger>
          <PopoverContent sideOffset={14} aria-label="Pick your size" className="w-auto max-w-[360px] p-3">
            <SizePicker
              size={size}
              sizes={sizes}
              onPick={(next) => {
                onChange({ size: next });
                setOpen("");
              }}
            />
          </PopoverContent>
        </Popover>
        <Button type="submit" className="min-h-[58px] px-8 text-lg">
          Find it
        </Button>
      </form>

      <Dialog open={open === "sheet"} onOpenChange={(next) => setOpen(next ? "sheet" : "")}>
        <DialogContent className="max-h-[calc(100dvh-24px)] content-start">
          <DialogHeader>
            <DialogTitle>Who do you want to be?</DialogTitle>
            <DialogDescription className="sr-only">Search by character, day and size.</DialogDescription>
          </DialogHeader>
          <form role="search" onSubmit={submit} className="grid gap-5">
            <div>
              <label htmlFor={`${id}-phone`} className="sr-only">
                Character or costume
              </label>
              {nameField(
                `${id}-phone`,
                "min-h-14 w-full rounded-2xl border-0 bg-tile px-[18px] text-[17px] outline-offset-0"
              )}
            </div>
            <div>
              <strong className="mb-1 block">For when?</strong>
              <WearCalendar value={wear} onPick={(day) => onChange({ wear: day })} />
            </div>
            <div>
              <strong className="mb-2 block">Your size</strong>
              <SizePicker size={size} sizes={sizes} onPick={(next) => onChange({ size: next })} />
            </div>
            <Button type="submit" size="lg">
              Find it
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
