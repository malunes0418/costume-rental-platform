"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { myReservations } from "./account";
import { useAuth } from "./auth";

export type CartOpenOptions = {
  vendorId?: number;
  reservationIds?: number[];
  step?: "CART" | "UPLOAD";
};

interface CartContextType {
  isCartOpen: boolean;
  cartOpenOptions: CartOpenOptions | null;
  openCart: (options?: CartOpenOptions) => void;
  closeCart: () => void;
  clearCartOpenOptions: () => void;
  refreshKey: number;
  triggerRefresh: () => void;
  cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartOpenOptions, setCartOpenOptions] = useState<CartOpenOptions | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  const openCart = useCallback((options?: CartOpenOptions) => {
    setCartOpenOptions(options ?? null);
    setIsCartOpen(true);
  }, []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const clearCartOpenOptions = useCallback(() => setCartOpenOptions(null), []);
  const triggerRefresh = useCallback(() => setRefreshKey((prev) => prev + 1), []);

  useEffect(() => {
    if (!user || user.role === "ADMIN") {
      setCartCount(0);
      return;
    }
    let cancelled = false;
    myReservations()
      .then((rows) => {
        if (cancelled) return;
        setCartCount(rows.filter((row) => row.status === "CART").length);
      })
      .catch(() => {
        if (!cancelled) setCartCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [user, refreshKey]);

  return (
    <CartContext.Provider
      value={{
        isCartOpen,
        cartOpenOptions,
        openCart,
        closeCart,
        clearCartOpenOptions,
        refreshKey,
        triggerRefresh,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
