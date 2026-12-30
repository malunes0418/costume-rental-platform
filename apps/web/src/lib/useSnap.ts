"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { resolveApiAsset } from "./assets";
import { snapCostume, type Costume } from "./costumes";
import { mainPhoto } from "./photo";

type SnapFilters = { q?: string; category?: string; size?: string; wearDate: string };
type SnapState = {
  key: string;
  costume: Costume | null;
  last: Costume | null;
  turn: number;
  nobody: boolean;
  failed: boolean;
};

const REMEMBER = 8;
/** Long enough to see the hand wind up when the answer comes back at once. */
const WIND_UP_MS = 160;
/** A slow photo holds the snap this long at most, then loads in place. */
const PHOTO_WAIT_MS = 1200;

const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

/** Gets the photo ready first, so the spark opens on a costume and not an empty frame. */
async function readyPhoto(costume: Costume | null) {
  const url = mainPhoto(costume)?.image_url;
  if (!url) return;
  const image = new window.Image();
  image.src = resolveApiAsset(url);
  await Promise.race([image.decode().catch(() => undefined), wait(PHOTO_WAIT_MS)]);
}

function nextTurn(prev: SnapState | null, key: string, costume: Costume | null, failed = false): SnapState {
  return {
    key,
    costume,
    last: prev?.costume ?? null,
    turn: (prev?.turn ?? 0) + 1,
    nobody: !costume && !failed,
    failed
  };
}

/**
 * Picks a random costume that is free that day. Snapping again avoids the last few.
 * `firstAfter` keeps the first snap from landing while the page is still opening.
 */
export function useSnap(filters: SnapFilters, firstAfter = 0) {
  const key = JSON.stringify(filters);
  const [state, setState] = useState<SnapState | null>(null);
  const [busy, setBusy] = useState(false);
  const seen = useRef<number[]>([]);
  const opened = useRef(false);

  const draw = useCallback(async (forKey: string) => {
    const { costume } = await snapCostume(JSON.parse(forKey) as SnapFilters, seen.current);
    if (costume) seen.current = [...seen.current, costume.id].slice(-REMEMBER);
    await readyPhoto(costume);
    return costume;
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([draw(key), wait(opened.current ? WIND_UP_MS : firstAfter)])
      .then(([costume]) => {
        if (!cancelled) setState((prev) => nextTurn(prev, key, costume));
      })
      .catch(() => {
        if (!cancelled) setState((prev) => nextTurn(prev, key, null, true));
      })
      .finally(() => {
        if (!cancelled) opened.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [draw, key, firstAfter]);

  const snap = useCallback(async () => {
    setBusy(true);
    try {
      const [costume] = await Promise.all([draw(key), wait(WIND_UP_MS)]);
      setState((prev) => nextTurn(prev, key, costume));
    } catch {
      setState((prev) => (prev ? { ...prev, failed: true } : prev));
    } finally {
      setBusy(false);
    }
  }, [draw, key]);

  return {
    costume: state?.costume ?? null,
    /** The look before this one. */
    last: state?.last ?? null,
    turn: state?.turn ?? 0,
    nobody: state?.key === key && state.nobody,
    failed: state?.failed ?? false,
    busy,
    /** Waiting on a costume, whether someone snapped or the day or filters changed. */
    winding: busy || state?.key !== key,
    snap
  };
}
