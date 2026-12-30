"use client";

import Link from "next/link";

import { JobCard } from "@/components/shop/JobCard";
import { RackCalendar } from "@/components/shop/RackCalendar";
import { SnapHand } from "@/components/snap/art";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { costumeOf } from "@/lib/bookingStatus";
import { countWord } from "@/lib/cart";
import { isOpenDispute } from "@/lib/disputes";
import { groupRentals, isForToday } from "@/lib/shopDesk";
import { useShop } from "@/lib/ShopContext";
import { fullDay, manilaToday } from "@/lib/wearDate";

function headline(count: number) {
  if (!count) return "All caught up";
  return `${countWord(count, "thing", "things")} to do today`;
}

function WaitingForReview() {
  const { name, costumes } = useShop();
  return (
    <>
      <Stage
        tone="ink"
        title="We're checking your shop"
        lead={`A person reads every application. We'll tell you as soon as ${name} can open.`}
        aside={<SnapHand className="-mb-8 hidden h-64 text-coral sm:block" />}
      >
        <Link href="/vendor/inventory/new" className={buttonVariants({ size: "lg" })}>
          {costumes.length ? "Add another costume" : "Add your first costume"}
        </Link>
      </Stage>
      <main className="shell shell-narrow pb-16 pt-6">
        <p className="m-0 max-w-[40em] text-lg">
          Get your costumes ready while you wait. Nobody sees them until you&apos;re approved and you list them.
        </p>
        <Link href="/vendor/apply" className="text-link mt-4">
          See what you sent us
        </Link>
      </main>
    </>
  );
}

export default function ShopTodayPage() {
  const { profile, name, reservations, costumes } = useShop();
  if (profile.vendorStatus === "PENDING") return <WaitingForReview />;

  const { todo, going } = groupRentals(reservations, profile.fee_rate);
  const jobs = todo.filter((job) => isForToday(job));
  const later = todo.length - jobs.length;
  const problems = going.filter((reservation) => reservation.disputes?.some(isOpenDispute));
  const noAccount = profile.blockingReasons.includes("PAYMENT_DETAILS_REQUIRED");

  return (
    <>
      <Stage
        tone="ink"
        title={noAccount ? "One last thing before you open" : headline(jobs.length)}
        lead={`${name}, ${fullDay(manilaToday())}`}
        aside={
          // An empty shop gets this button in the page instead.
          costumes.length || noAccount ? (
            <Link
              href="/vendor/inventory/new"
              className={buttonVariants({
                variant: jobs.length || noAccount ? "secondary" : "default",
                className: "mb-1 max-lg:hidden"
              })}
            >
              Add a costume
            </Link>
          ) : null
        }
      >
        {noAccount ? (
          <Link href="/vendor/settings" className={buttonVariants({ size: "lg" })}>
            Tell us where your money goes
          </Link>
        ) : null}
      </Stage>
      <main className="shell shell-narrow grid grid-cols-1 gap-11 pb-16 pt-4">
        <div className="grid grid-cols-1 gap-6 empty:hidden">
          {jobs.length ? (
            <section aria-label="To do" className="grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
              <h2 className="sr-only">To do</h2>
              {jobs.map((job, index) => (
                <JobCard key={`${job.kind}-${job.reservation.id}-${job.refund?.id ?? 0}`} job={job} lead={!index} />
              ))}
            </section>
          ) : noAccount ? null : costumes.length ? (
            <p className="m-0 text-lg">
              {going.length || later ? "Nothing needs you right now. We'll tell you when it does." : "No bookings yet. Good photos and a size guide bring the first ones in."}
            </p>
          ) : (
            <EmptyState
              title="Put something on the rack"
              action={
                <Link href="/vendor/inventory/new" className={buttonVariants()}>
                  Add a costume
                </Link>
              }
            >
              Four quick phone photos are enough to start.
            </EmptyState>
          )}
          {problems.length || later ? (
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {problems.map((reservation) => (
                <li key={reservation.id}>
                  <strong>Problem with {costumeOf(reservation)?.name}.</strong>{" "}
                  <Link href={`/vendor/reservations/${reservation.id}`} className="font-bold">
                    See what was said
                  </Link>
                </li>
              ))}
              {later ? (
                <li>
                  {later === 1 ? "One more to pack" : `${later} more to pack`} later on.{" "}
                  <Link href="/vendor/reservations" className="font-bold">
                    See your rentals
                  </Link>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
        <RackCalendar costumes={costumes} reservations={reservations} />
      </main>
    </>
  );
}
