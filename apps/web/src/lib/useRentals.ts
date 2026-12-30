"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";

import { myPayments, myReservations, type Payment, type ReservationWithItems } from "./account";
import { ApiError } from "./api";
import { useCart } from "./CartContext";
import { myReviews, type Review } from "./costumes";
import { syncPayMongoCheckout } from "./paymongo";
import { sayPageIsStale } from "./stalePage";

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

  const onFailed = useEffectEvent((id: number, error: unknown) => {
    // A failed refresh keeps what is already on the page, and says so.
    if (state?.userId === id && !state.error) {
      sayPageIsStale(triggerRefresh);
      return;
    }
    const message = error instanceof ApiError ? error.message : "Check your connection and try again.";
    setState({ userId: id, reservations: [], payments: [], reviews: [], error: message });
  });

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    load()
      .then((next) => {
        if (!cancelled) setState({ userId, ...next });
      })
      .catch((error: unknown) => {
        if (!cancelled) onFailed(userId, error);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, load, refreshKey]);

  const refresh = useCallback(() => {
    // With only an error on the page, go back to loading so "Try again" visibly does something.
    setState((last) => (last?.error ? null : last));
    triggerRefresh();
  }, [triggerRefresh]);

  return { rentals: state && state.userId === userId ? state : null, refresh };
}
