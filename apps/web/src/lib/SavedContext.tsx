"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { addWishlist, myWishlist, removeWishlist } from "./account";
import { useAuth } from "./auth";

type SavedContextValue = {
  savedIds: ReadonlySet<number>;
  /** Hearts taken off since the list was read. True even when the list itself never loaded. */
  isRemoved: (costumeId: number) => boolean;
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

  // Taps made while the list was still loading. They are newer than what the server sends back.
  const early = useRef(new Map<number, boolean>());
  const [removed, setRemoved] = useState<{ userId: number | null; ids: ReadonlySet<number> }>({ userId: null, ids: NOTHING });

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const taps = early.current;
    taps.clear();
    myWishlist()
      .then((rows) => {
        if (cancelled) return;
        let ids: ReadonlySet<number> = new Set(rows.map((row) => Number(row.costume_id)));
        for (const [id, present] of taps) ids = withId(ids, id, present);
        setSaved({ userId, ids });
      })
      .catch(() => {
        if (!cancelled) setSaved((current) => (current?.userId === userId ? current : { userId, ids: NOTHING }));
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
      const apply = (present: boolean) => {
        early.current.set(costumeId, present);
        setRemoved((current) => ({ userId, ids: withId(current.userId === userId ? current.ids : NOTHING, costumeId, !present) }));
        setSaved((current) => ({
          userId,
          ids: withId(current?.userId === userId ? current.ids : NOTHING, costumeId, present)
        }));
      };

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

  const removedIds = removed.userId === userId ? removed.ids : NOTHING;
  const value = useMemo(
    () => ({
      savedIds,
      isSaved: (costumeId: number) => savedIds.has(costumeId),
      isRemoved: (costumeId: number) => removedIds.has(costumeId),
      toggleSaved
    }),
    [savedIds, removedIds, toggleSaved]
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved() {
  const context = useContext(SavedContext);
  if (!context) throw new Error("useSaved must be used within SavedProvider");
  return context;
}
