"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { addWishlist, myWishlist, removeWishlist } from "./account";
import { useAuth } from "./auth";

type SavedContextValue = {
  savedIds: ReadonlySet<number>;
  isSaved: (costumeId: number) => boolean;
  /** Resolves to the new state; throws if it could not be saved. */
  toggleSaved: (costumeId: number) => Promise<boolean>;
};

const SavedContext = createContext<SavedContextValue | null>(null);

const NOTHING: ReadonlySet<number> = new Set();

function withId(ids: ReadonlySet<number>, id: number, present: boolean) {
  const next = new Set(ids);
  if (present) next.add(id);
  else next.delete(id);
  return next;
}

/** One copy of "what have I saved", shared by the header, the rack and the costume page. */
export function SavedProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user && user.role !== "ADMIN" ? user.id : null;
  const [saved, setSaved] = useState<{ userId: number; ids: ReadonlySet<number> } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    myWishlist()
      .then((rows) => {
        if (!cancelled) setSaved({ userId, ids: new Set(rows.map((row) => Number(row.costume_id))) });
      })
      .catch(() => {
        if (!cancelled) setSaved({ userId, ids: NOTHING });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const savedIds = userId && saved?.userId === userId ? saved.ids : NOTHING;

  const toggleSaved = useCallback(
    async (costumeId: number) => {
      if (!userId) throw new Error("Log in first");
      const next = !savedIds.has(costumeId);
      const apply = (present: boolean) =>
        setSaved((current) => ({
          userId,
          ids: withId(current?.userId === userId ? current.ids : NOTHING, costumeId, present)
        }));

      apply(next);
      try {
        await (next ? addWishlist(costumeId) : removeWishlist(costumeId));
        return next;
      } catch (error) {
        apply(!next);
        throw error;
      }
    },
    [savedIds, userId]
  );

  const value = useMemo(
    () => ({ savedIds, isSaved: (costumeId: number) => savedIds.has(costumeId), toggleSaved }),
    [savedIds, toggleSaved]
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved() {
  const context = useContext(SavedContext);
  if (!context) throw new Error("useSaved must be used within SavedProvider");
  return context;
}
