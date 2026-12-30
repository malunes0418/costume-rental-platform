"use client";

import { useCallback, useEffect, useState } from "react";

import { listSavedLocations, myPayments, myReservations } from "./account";
import { ApiError } from "./api";
import { useCart } from "./CartContext";
import { shopCarts, type ShopCart } from "./cart";
import type { SavedLocation } from "./fulfillment";
import { sayPageIsStale } from "./stalePage";

type CartPage = {
  shops: ShopCart[];
  addresses: SavedLocation[];
  error: string | null;
};

export function useCartPage(userId: number | undefined) {
  const { triggerRefresh } = useCart();
  const [page, setPage] = useState<CartPage | null>(null);
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async () => {
    const [reservations, payments, addresses] = await Promise.all([
      myReservations(),
      myPayments(),
      listSavedLocations()
    ]);
    return { shops: shopCarts(reservations, payments), addresses, error: null };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    load()
      .then((next) => {
        if (!cancelled) setPage(next);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof ApiError ? error.message : "Check your connection and try again.";
        // Reading it again after the first time keeps what is already on the page.
        setPage((last) => (last && !last.error ? last : { shops: [], addresses: [], error: message }));
      });
    return () => {
      cancelled = true;
    };
  }, [userId, load, attempt]);

  /** Reads the cart again after a change, here and in the header. Never throws: the change itself is saved. */
  const refresh = useCallback(async () => {
    triggerRefresh();
    try {
      setPage(await load());
    } catch {
      sayPageIsStale(() => setAttempt((count) => count + 1));
    }
  }, [load, triggerRefresh]);

  const retry = useCallback(() => {
    setPage(null);
    setAttempt((count) => count + 1);
  }, []);

  return { page, refresh, retry };
}

