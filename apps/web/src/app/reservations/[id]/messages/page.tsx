"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CalendarIcon as CalendarDays } from "@radix-ui/react-icons";

import { ReservationThread } from "@/components/chat/ReservationThread";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { myReservations, type ReservationWithItems } from "@/lib/account";
import {
  isReservationChatAvailable,
  renterCounterpartName,
  reservationCostumeName,
  reservationDateRangeLabel
} from "@/lib/reservationChatMeta";
import { getReservationStatusMeta } from "@/lib/reservationStatus";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

function Unavailable({ message }: { message: string }) {
  return (
    <div className="min-h-screen reservations-shell">
      <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-20 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-6">
          <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
            <CalendarDays className="mx-auto size-10" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">Conversation unavailable</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
          </div>
          <Link href="/reservations" className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}>
            Back to reservations
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ReservationMessagesPage() {
  const params = useParams<{ id: string }>();
  const reservationId = Number(params.id);
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [reservation, setReservation] = useState<ReservationWithItems | null | undefined>(undefined);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.replace(`/login?next=/reservations/${params.id}/messages`);
      return;
    }
    if (user.role === "ADMIN") {
      setReservation(null);
      return;
    }
    if (!Number.isFinite(reservationId) || reservationId <= 0) {
      setReservation(null);
      return;
    }

    let cancelled = false;
    myReservations()
      .then((rows) => {
        if (cancelled) return;
        const match = rows.find((row) => row.id === reservationId) ?? null;
        setReservation(match);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(`/login?next=/reservations/${params.id}/messages`);
          return;
        }
        setReservation(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, params.id, reservationId, router, user]);

  const statusLabel = useMemo(() => {
    if (!reservation) return undefined;
    return getReservationStatusMeta(reservation.status).label;
  }, [reservation]);

  if (isAuthLoading || reservation === undefined) {
    return (
      <div className="min-h-screen reservations-shell">
        <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-10 w-64" />
          <Skeleton className="mt-8 h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!reservation || !isReservationChatAvailable(reservation.status)) {
    return <Unavailable message="This conversation isn’t available." />;
  }

  return (
    <div className="min-h-screen reservations-shell">
      <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10">
        <ReservationThread
          reservationId={reservation.id}
          density="full"
          currentUserId={user.id}
          counterpartName={renterCounterpartName(reservation)}
          costumeName={reservationCostumeName(reservation)}
          statusLabel={statusLabel}
          dateRangeLabel={reservationDateRangeLabel(reservation.start_date, reservation.end_date)}
          fullHref={`/reservations/${reservation.id}/messages`}
          backHref="/reservations"
        />
      </div>
    </div>
  );
}
