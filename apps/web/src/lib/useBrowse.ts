"use client";

import { useEffect, useMemo, useState } from "react";

import { ApiError } from "./api";
import { listCostumeBrowseMeta, listCostumes, type Costume, type CostumeBrowseMeta, type CostumeListQuery } from "./costumes";

export const PAGE_SIZE = 20;

type Loaded = { key: string; batches: Costume[][]; total: number; error: string | null };

/** Costumes for one set of filters, fetched a batch at a time. Changing the filters starts again. */
export function useBrowse(query: CostumeListQuery) {
  const key = JSON.stringify(query);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pages, setPages] = useState<{ key: string; page: number }>({ key, page: 1 });
  const [attempt, setAttempt] = useState(0);
  const page = pages.key === key ? pages.page : 1;

  useEffect(() => {
    let cancelled = false;
    listCostumes({ ...(JSON.parse(key) as CostumeListQuery), page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (cancelled) return;
        setLoaded((prev) => {
          const kept = prev?.key === key ? prev.batches.slice(0, page - 1) : [];
          return { key, batches: [...kept, result.data], total: result.total, error: null };
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof ApiError ? error.message : "Check your connection and try again.";
        setLoaded((prev) =>
          prev?.key === key ? { ...prev, error: message } : { key, batches: [], total: 0, error: message }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [key, page, attempt]);

  const current = loaded?.key === key ? loaded : null;
  const shown = current?.batches.reduce((sum, batch) => sum + batch.length, 0) ?? 0;

  return {
    batches: current?.batches ?? [],
    total: current?.total ?? 0,
    shown,
    isLoading: !current,
    isLoadingMore: Boolean(current && !current.error && current.batches.length < page),
    error: current?.error ?? null,
    showMore: () => setPages({ key, page: page + 1 }),
    retry: () => {
      setLoaded((prev) => (prev?.key === key ? { ...prev, error: null } : prev));
      setAttempt((count) => count + 1);
    }
  };
}

export function useBrowseMeta(query: Pick<CostumeListQuery, "q" | "category">) {
  const { q, category } = query;
  const [meta, setMeta] = useState<CostumeBrowseMeta | null>(null);

  useEffect(() => {
    let cancelled = false;
    listCostumeBrowseMeta({ q, category })
      .then((result) => {
        if (!cancelled) setMeta(result);
      })
      .catch(() => {
        // Filters fall back to what is already known; the costumes themselves still load.
      });
    return () => {
      cancelled = true;
    };
  }, [q, category]);

  return useMemo(
    () => meta ?? { sizes: [], genders: [], themes: [], priceMin: 0, priceMax: 0 },
    [meta]
  );
}
