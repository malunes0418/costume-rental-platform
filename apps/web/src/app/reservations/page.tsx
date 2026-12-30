"use client";

import Link from "next/link";
import { useState } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { RateIt } from "@/components/rentals/RateIt";
import { RentalRow } from "@/components/rentals/RentalRow";
import { RentalStage } from "@/components/rentals/RentalStage";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { costumeOf, sortRentals } from "@/lib/bookingStatus";
import { useRentals } from "@/lib/useRentals";

const PAST_SHOWN = 6;

export default function RentalsPage() {
  const { user, isLoading } = useAuth();
  const { rentals, refresh } = useRentals(user?.id);
  const [allPast, setAllPast] = useState(false);

  if (!user && !isLoading) return <LoginFirst title="Log in to see your rentals" next="/reservations" />;

  if (!rentals) {
    return (
      <>
        <Stage title="Your rentals" />
        <main aria-busy="true" className="shell shell-narrow grid gap-3.5 pb-16 pt-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="aspect-[4/5] rounded-xl" />
          ))}
        </main>
      </>
    );
  }

  if (rentals.error) {
    return (
      <>
        <Stage title="Your rentals" />
        <main className="shell shell-narrow pb-16 pt-5">
          <LoadFailure message={rentals.error} onRetry={refresh} />
        </main>
      </>
    );
  }

  const { active, past } = sortRentals(rentals.reservations, rentals.payments);
  const [lead, ...later] = active;
  const rated = new Set(rentals.reviews.map((review) => Number(review.costume_id)));
  const seen = new Set<number>();
  const toRate = past.filter((reservation) => {
    const id = costumeOf(reservation)?.id;
    if (reservation.status !== "COMPLETED" || !id || rated.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const asking = toRate.slice(0, 2);
  const shownPast = allPast ? past : past.slice(0, PAST_SHOWN);

  return (
    <>
      {lead ? (
        <RentalStage key={lead.id} reservation={lead} payments={rentals.payments} onChanged={refresh} />
      ) : (
        <Stage title={past.length ? "Nothing booked right now" : "Your rentals"} />
      )}
      <main className="shell shell-narrow grid grid-cols-1 gap-14 pb-16 pt-6">
        {lead ? (
          <Link href={`/reservations/${lead.id}`} className={buttonVariants({ variant: "secondary", className: "justify-self-start" })}>
            Dates, address and money
          </Link>
        ) : (
          <EmptyState
            title={past.length ? "Who's next?" : "Nothing booked yet"}
            action={
              <Link href="/" className={buttonVariants()}>
                Find a costume
              </Link>
            }
          >
            Pick a day and see who you could be.
          </EmptyState>
        )}
        {later.length ? (
          <section>
            <h2 className="m-0 pb-3.5 text-[30px]">Next up</h2>
            <div className="grid grid-cols-1 gap-x-10 gap-y-7 lg:grid-cols-2">
              {later.map((reservation) => (
                <RentalRow key={reservation.id} reservation={reservation} payments={rentals.payments} />
              ))}
            </div>
          </section>
        ) : null}
        {asking.length ? (
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
            {asking.map((reservation) => (
              <RateIt key={reservation.id} reservation={reservation} onSaved={refresh} />
            ))}
          </div>
        ) : null}
        {past.length ? (
          <section>
            <h2 className="m-0 pb-3.5 text-[30px]">Before</h2>
            <div className="grid grid-cols-1 gap-x-10 gap-y-7 lg:grid-cols-2">
              {shownPast.map((reservation) => (
                <RentalRow key={reservation.id} reservation={reservation} payments={rentals.payments} />
              ))}
            </div>
            {past.length > shownPast.length ? (
              <Button variant="secondary" className="mt-7" onClick={() => setAllPast(true)}>
                Show all {past.length}
              </Button>
            ) : null}
          </section>
        ) : null}
      </main>
    </>
  );
}
