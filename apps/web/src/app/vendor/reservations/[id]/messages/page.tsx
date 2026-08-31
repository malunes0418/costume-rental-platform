"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ChatBubbleIcon } from "@radix-ui/react-icons";

import { ReservationThread } from "@/components/chat/ReservationThread";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import {
  reservationCostumeName,
  reservationDateRangeLabel,
  vendorCounterpartName
} from "@/lib/reservationChatMeta";
import { getReservationStatusMeta } from "@/lib/reservationStatus";
import { cn } from "@/lib/utils";
import { listVendorReservations, type Reservation } from "@/lib/vendor";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export default function VendorReservationMessagesPage() {
  const params = useParams<{ id: string }>();
  const reservationId = Number(params.id);
  const { user, isLoading: isAuthLoading } = useAuth();
  const [reservation, setReservation] = useState<Reservation | null | undefined>(undefined);

  useEffect(() => {
    if (isAuthLoading || !user) return;
    if (!Number.isFinite(reservationId) || reservationId <= 0) {
      setReservation(null);
      return;
    }

    let cancelled = false;
    listVendorReservations()
      .then((rows) => {
        if (cancelled) return;
        setReservation(rows.find((row) => row.id === reservationId) ?? null);
      })
      .catch(() => {
        if (!cancelled) setReservation(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, reservationId, user]);

  const statusLabel = useMemo(() => {
    if (!reservation) return undefined;
    return getReservationStatusMeta(reservation.status).label;
  }, [reservation]);

  if (isAuthLoading || !user || reservation === undefined) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-12">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-10 w-64" />
        <Skeleton className="mt-8 h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-20 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-6">
          <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
            <ChatBubbleIcon className="mx-auto size-10" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">Conversation unavailable</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">This conversation isn’t available.</p>
          </div>
          <Link
            href="/vendor/reservations"
            className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}
          >
            Back to reservations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[720px] px-6 pb-24 pt-12">
      <ReservationThread
        reservationId={reservation.id}
        density="full"
        currentUserId={user.id}
        counterpartName={vendorCounterpartName(reservation)}
        costumeName={reservationCostumeName(reservation)}
        statusLabel={statusLabel}
        dateRangeLabel={reservationDateRangeLabel(reservation.start_date, reservation.end_date)}
        fullHref={`/vendor/reservations/${reservation.id}/messages`}
        backHref="/vendor/reservations"
      />
    </div>
  );
}
