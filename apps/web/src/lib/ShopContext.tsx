"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { sayPageIsStale } from "./stalePage";
import {
  getVendorProfile,
  listVendorCostumes,
  listVendorReservations,
  type ShopReservation,
  type VendorCostume,
  type VendorProfile
} from "./vendor";

type ShopData = {
  profile: VendorProfile;
  reservations: ShopReservation[];
  costumes: VendorCostume[];
};

type ShopContextValue = ShopData & {
  name: string;
  /** Reads everything again, keeping what is on the page until it arrives. Never throws: call it once a change is saved. */
  refresh: () => Promise<void>;
};

const ShopContext = createContext<ShopContextValue | null>(null);

async function readShop(): Promise<ShopData> {
  const profile = await getVendorProfile();
  const approved = profile.vendorStatus === "APPROVED";
  const [reservations, costumes] = await Promise.all([
    approved ? listVendorReservations() : [],
    profile.canManageDrafts ? listVendorCostumes() : []
  ]);
  return { profile, reservations, costumes };
}

type ShopProviderProps = {
  userId: number;
  /** Stays in place while the shop loads, so a menu opened early doesn't close. Null until the shop is read. */
  header: (shop: ShopData | null) => ReactNode;
  loading: ReactNode;
  failed: (retry: () => void) => ReactNode;
  children: ReactNode;
};

/** The shop, its costumes and its bookings, shared by every shop page. */
export function ShopProvider({ userId, header, loading, failed, children }: ShopProviderProps) {
  const [state, setState] = useState<{ userId: number; data: ShopData | null } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    readShop()
      .then((data) => {
        if (!cancelled) setState({ userId, data });
      })
      .catch(() => {
        if (cancelled) return;
        // Reading it again after the first time keeps what is already on the page.
        setState((last) => (last?.userId === userId && last.data ? last : { userId, data: null }));
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  const refresh = useCallback(async () => {
    try {
      const data = await readShop();
      setState({ userId, data });
    } catch {
      sayPageIsStale(() => setAttempt((count) => count + 1));
    }
  }, [userId]);

  const current = state?.userId === userId ? state : null;
  const data = current?.data ?? null;
  const value = useMemo(
    () => (data ? { ...data, name: data.profile.profile?.business_name?.trim() || "Your shop", refresh } : null),
    [data, refresh]
  );

  function retry() {
    setState(null);
    setAttempt((count) => count + 1);
  }

  return (
    <ShopContext.Provider value={value}>
      {header(data)}
      {!current ? loading : value ? children : failed(retry)}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used on a shop page");
  return context;
}
