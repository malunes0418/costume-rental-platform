"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { myReservations } from "./account";
import { useAuth } from "./auth";

type CartContextType = {
  /** How many looks are in the cart. */
  cartCount: number;
  /** Goes up each time a look lands in the cart, not when the cart first loads. */
  cartLandings: number;
  refreshKey: number;
  /** Call after anything that changes the cart or a booking. */
  triggerRefresh: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const renterId = user && user.role !== "ADMIN" ? user.id : null;
  const [refreshKey, setRefreshKey] = useState(0);
  const [count, setCount] = useState<{ userId: number; looks: number; landings: number } | null>(null);
  const triggerRefresh = useCallback(() => setRefreshKey((prev) => prev + 1), []);

  useEffect(() => {
    if (!renterId) return;
    let cancelled = false;
    myReservations()
      .then((rows) => {
        if (cancelled) return;
        const looks = rows.filter((row) => row.status === "CART").length;
        setCount((last) => {
          const same = last?.userId === renterId ? last : null;
          const landed = same !== null && looks > same.looks;
          return { userId: renterId, looks, landings: (same?.landings ?? 0) + (landed ? 1 : 0) };
        });
      })
      .catch(() => {
        // The header simply shows no number.
      });
    return () => {
      cancelled = true;
    };
  }, [renterId, refreshKey]);

  const mine = count && count.userId === renterId ? count : null;
  const cartCount = mine?.looks ?? 0;
  const cartLandings = mine?.landings ?? 0;
  const value = useMemo(
    () => ({ cartCount, cartLandings, refreshKey, triggerRefresh }),
    [cartCount, cartLandings, refreshKey, triggerRefresh]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
