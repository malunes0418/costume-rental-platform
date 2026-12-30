"use client";

import { useState } from "react";

import { JobCard } from "@/components/shop/JobCard";
import { ShopRentalRow } from "@/components/shop/ShopRentalRow";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Button } from "@/components/ui/button";
import { countWord } from "@/lib/cart";
import { groupRentals } from "@/lib/shopDesk";
import { useShop } from "@/lib/ShopContext";

type View = "todo" | "going" | "past";

const PAST_STEP = 12;

const EMPTY: Record<View, { title: string; text: string }> = {
  todo: { title: "Nothing to do", text: "New bookings, boxes to pack and returns to check show up here." },
  going: { title: "Nothing on the way", text: "Bookings that are waiting, travelling or being worn show up here." },
  past: { title: "Nothing finished yet", text: "Finished and cancelled bookings end up here." }
};

export default function ShopRentalsPage() {
  const { reservations, profile } = useShop();
  const groups = groupRentals(reservations, profile.fee_rate);
  const [picked, setPicked] = useState<View | null>(null);
  const [pastShown, setPastShown] = useState(PAST_STEP);
  const view = picked ?? (groups.todo.length || !groups.going.length ? "todo" : "going");
  const rows = view === "going" ? groups.going : view === "past" ? groups.past.slice(0, pastShown) : [];
  const empty = view === "todo" ? !groups.todo.length : !rows.length;
  const open = new Set([...groups.todo.map((job) => job.reservation), ...groups.going].filter((row) => !groups.past.includes(row))).size;

  return (
    <>
      <Stage tone="ink" title={open ? `${countWord(open, "rental", "rentals")} on the go` : "Your rentals"} />
      <main className="shell shell-narrow pb-16 pt-4">
        <Tabs
          heading
          label="Rentals"
          value={view}
          onChange={setPicked}
          options={[
            { value: "todo", label: "To do", count: groups.todo.length },
            { value: "going", label: "On the go", count: groups.going.length },
            { value: "past", label: "Past" }
          ]}
        />
        <div className="pt-6">
          {empty ? (
            <EmptyState title={EMPTY[view].title}>{EMPTY[view].text}</EmptyState>
          ) : view === "todo" ? (
            <div className="grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
              {groups.todo.map((job, index) => (
                <JobCard key={`${job.kind}-${job.reservation.id}-${job.refund?.id ?? 0}`} job={job} lead={!index} />
              ))}
            </div>
          ) : (
            <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
              {rows.map((reservation) => (
                <ShopRentalRow key={reservation.id} reservation={reservation} />
              ))}
            </div>
          )}
          {view === "past" && groups.past.length > pastShown ? (
            <Button variant="secondary" className="mt-7" onClick={() => setPastShown((count) => count + PAST_STEP)}>
              Show more
            </Button>
          ) : null}
        </div>
      </main>
    </>
  );
}
