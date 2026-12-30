"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { myReservations } from "./account";
import { useAuth } from "./auth";

type CartContextType = {
  /** How many looks are in the cart. */
  cartCount: number;
  refreshKey: number;
  /** Call after anything that changes the cart or a booking. */
  triggerRefresh: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const renterId = user && user.role !== "ADMIN" ? user.id : null;
  const [refreshKey, setRefreshKey] = useState(0);
  const [count, setCount] = useState<{ userId: number; looks: number } | null>(null);
  const triggerRefresh = useCallback(() => setRefreshKey((prev) => prev + 1), []);

  useEffect(() => {
    if (!renterId) return;
    let cancelled = false;
    myReservations()
      .then((rows) => {
        if (!cancelled) setCount({ userId: renterId, looks: rows.filter((row) => row.status === "CART").length });
      })
      .catch(() => {
        // The header simply shows no number.
      });
    return () => {
      cancelled = true;
    };
  }, [renterId, refreshKey]);

  const cartCount = count && count.userId === renterId ? count.looks : 0;
  const value = useMemo(() => ({ cartCount, refreshKey, triggerRefresh }), [cartCount, refreshKey, triggerRefresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
