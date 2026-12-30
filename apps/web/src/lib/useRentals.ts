"use client";

import { useCallback, useEffect, useState } from "react";

import { myPayments, myReservations, type Payment, type ReservationWithItems } from "./account";
import { ApiError } from "./api";
import { useCart } from "./CartContext";
import { myReviews, type Review } from "./costumes";
import { syncPayMongoCheckout } from "./paymongo";

export type Rentals = {
  userId: number;
  reservations: ReservationWithItems[];
  payments: Payment[];
  reviews: Review[];
  error: string | null;
};

async function read() {
  const [reservations, payments, reviews] = await Promise.all([myReservations(), myPayments(), myReviews()]);
  return { reservations, payments, reviews, error: null };
}

/** Everything the renter has booked. Payments left open on PayMongo are checked first. */
export function useRentals(userId: number | undefined) {
  const { refreshKey, triggerRefresh } = useCart();
  const [state, setState] = useState<Rentals | null>(null);

  const load = useCallback(async () => {
    const first = await read();
    const open = first.payments.filter(
      (payment) => payment.provider === "PAYMONGO" && payment.status === "PENDING" && payment.request_reference
    );
    if (!open.length) return first;
    await Promise.all(open.map((payment) => syncPayMongoCheckout(payment.request_reference!).catch(() => null)));
    return read();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    load()
      .then((next) => {
        if (!cancelled) setState({ userId, ...next });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState((current) =>
          // A failed refresh keeps what is already on the page.
          current?.userId === userId && !current.error
            ? current
            : {
                userId,
                reservations: [],
                payments: [],
                reviews: [],
                error: error instanceof ApiError ? error.message : "Check your connection and try again."
              }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [userId, load, refreshKey]);

  return { rentals: state && state.userId === userId ? state : null, refresh: triggerRefresh };
}
