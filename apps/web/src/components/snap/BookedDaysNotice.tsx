"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

type BookedDaysNoticeProps = {
  /** When the shop's calendar gets checked instead, e.g. "when you add it". */
  checked: string;
  onRetry: () => Promise<unknown>;
  onInk?: boolean;
};

/** Said when the calendar can't show which days are gone, so an open day isn't taken as a promise. */
export function BookedDaysNotice({ checked, onRetry, onInk = false }: BookedDaysNoticeProps) {
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    await onRetry();
    setBusy(false);
  }

  return (
    <div role="status" className={cn("mb-2 rounded-xl px-4 pb-1 pt-3 leading-snug", onInk ? "bg-ink-soft" : "bg-cream")}>
      <p className="m-0">Booked days didn&apos;t load, so some of these may be taken. We check your day {checked}.</p>
      <button
        type="button"
        disabled={busy}
        onClick={retry}
        className="text-link border-0 bg-transparent p-0"
      >
        {busy ? "Loading" : "Try again"}
      </button>
    </div>
  );
}
