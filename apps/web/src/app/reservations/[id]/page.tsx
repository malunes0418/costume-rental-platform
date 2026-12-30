"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { RentalDetails } from "@/components/rentals/RentalDetails";
import { RentalStage } from "@/components/rentals/RentalStage";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { DisputeThread } from "@/components/snap/DisputeThread";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReservationWithItems } from "@/lib/account";
import { useAuth } from "@/lib/auth";
import { listDisputes, replyToDispute, type Dispute } from "@/lib/disputes";
import { useRentals } from "@/lib/useRentals";

function useDisputes(reservation: ReservationWithItems | undefined) {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const id = reservation?.id;
  const count = reservation?.disputes?.length ?? 0;

  useEffect(() => {
    if (!id || !count) return;
    let cancelled = false;
    listDisputes(id)
      .then((list) => {
        if (!cancelled) setDisputes(list);
      })
      .catch(() => {
        // The headline already says there is an open problem.
      });
    return () => {
      cancelled = true;
    };
  }, [id, count]);

  return { disputes: count ? disputes : [], setDisputes };
}

export default function RentalPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { user, isLoading } = useAuth();
  const { rentals, refresh } = useRentals(user?.id);
  const reservation = rentals?.reservations.find((row) => row.id === id && row.status !== "CART");
  const { disputes, setDisputes } = useDisputes(reservation);

  if (!user && !isLoading) return <LoginFirst title="Log in to see this rental" next={`/reservations/${id}`} />;

  if (!rentals) {
    return (
      <>
        <Stage title="Your rental" />
        <main aria-busy="true" className="shell shell-narrow pb-16 pt-5">
          <Skeleton className="h-72 rounded-3xl" />
        </main>
      </>
    );
  }

  if (!reservation) {
    return (
      <>
        <Stage title="Your rental" />
        <main className="shell shell-narrow pb-16 pt-5">
          {rentals.error ? (
            <LoadFailure message={rentals.error} onRetry={refresh} />
          ) : (
            <EmptyState
              title="That rental isn't on your account"
              action={
                <Link href="/reservations" className={buttonVariants()}>
                  See your rentals
                </Link>
              }
            >
              It may belong to another login.
            </EmptyState>
          )}
        </main>
      </>
    );
  }

  return (
    <>
      <RentalStage reservation={reservation} payments={rentals.payments} onChanged={refresh} />
      <main className="shell shell-narrow grid gap-12 pb-16 pt-9">
        {disputes.map((dispute) => (
          <DisputeThread
            key={dispute.id}
            dispute={dispute}
            viewer="RENTER"
            onReply={async (message) => {
              const next = await replyToDispute(id, dispute.id, message);
              setDisputes((list) => list.map((row) => (row.id === next.id ? next : row)));
            }}
          />
        ))}
        <RentalDetails reservation={reservation} payments={rentals.payments} onChanged={refresh} />
        <Link href="/reservations" className="text-link justify-self-start">
          All your rentals
        </Link>
      </main>
    </>
  );
}
