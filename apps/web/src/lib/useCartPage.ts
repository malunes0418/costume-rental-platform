"use client";

import { useCallback, useEffect, useState } from "react";

import { listSavedLocations, myPayments, myReservations } from "./account";
import { ApiError } from "./api";
import { useCart } from "./CartContext";
import { shopCarts, type ShopCart } from "./cart";
import type { SavedLocation } from "./fulfillment";

type CartPage = {
  shops: ShopCart[];
  addresses: SavedLocation[];
  error: string | null;
};

export function useCartPage(userId: number | undefined) {
  const { triggerRefresh } = useCart();
  const [page, setPage] = useState<CartPage | null>(null);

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
        setPage({
          shops: [],
          addresses: [],
          error: error instanceof ApiError ? error.message : "Check your connection and try again."
        });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, load]);

  /** Reads the cart again after a change, here and in the header. */
  const refresh = useCallback(async () => {
    triggerRefresh();
    setPage(await load());
  }, [load, triggerRefresh]);

  return { page, refresh, retry: () => void refresh().catch(() => undefined) };
}

