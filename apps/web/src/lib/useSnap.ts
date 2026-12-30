"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { snapCostume, type Costume } from "./costumes";

type SnapFilters = { q?: string; category?: string; size?: string; wearDate: string };
type SnapState = { key: string; costume: Costume | null; turn: number; nobody: boolean; failed: boolean };

const REMEMBER = 8;

/** Picks a random costume that is free that day. Snapping again avoids the last few. */
export function useSnap(filters: SnapFilters) {
  const key = JSON.stringify(filters);
  const [state, setState] = useState<SnapState | null>(null);
  const [busy, setBusy] = useState(false);
  const seen = useRef<number[]>([]);

  const draw = useCallback(async (forKey: string) => {
    const { costume } = await snapCostume(JSON.parse(forKey) as SnapFilters, seen.current);
    if (costume) seen.current = [...seen.current, costume.id].slice(-REMEMBER);
    return costume;
  }, []);

  useEffect(() => {
    let cancelled = false;
    draw(key)
      .then((costume) => {
        if (!cancelled) {
          setState((prev) => ({ key, costume, turn: (prev?.turn ?? 0) + 1, nobody: !costume, failed: false }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState((prev) => ({ key, costume: null, turn: (prev?.turn ?? 0) + 1, nobody: false, failed: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [draw, key]);

  const snap = useCallback(async () => {
    setBusy(true);
    try {
      const costume = await draw(key);
      setState((prev) => ({ key, costume, turn: (prev?.turn ?? 0) + 1, nobody: !costume, failed: false }));
    } catch {
      setState((prev) => (prev ? { ...prev, failed: true } : prev));
    } finally {
      setBusy(false);
    }
  }, [draw, key]);

  return {
    costume: state?.costume ?? null,
    turn: state?.turn ?? 0,
    nobody: state?.key === key && state.nobody,
    failed: state?.failed ?? false,
    busy,
    snap
  };
}
