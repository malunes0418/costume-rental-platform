"use client";

import type { ReactNode } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Button } from "@/components/ui/button";
import type { Loaded } from "@/lib/useLoaded";

type TeamListProps<T> = {
  list: Pick<Loaded<unknown>, "loading" | "failed" | "reload">;
  rows: T[];
  /** What to say when there is nothing. */
  empty: ReactNode;
  children: (row: T) => ReactNode;
};

export function TeamList<T>({ list, rows, empty, children }: TeamListProps<T>) {
  if (list.failed) return <LoadFailure message="Check your connection and try again." onRetry={list.reload} />;
  if (list.loading) {
    return (
      <div aria-busy="true" className="grid gap-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-[104px] animate-pulse rounded-2xl bg-tile" />
        ))}
      </div>
    );
  }
  if (!rows.length) return <p className="m-0 border-t border-line py-6 text-lg">{empty}</p>;
  return <ul className="m-0 list-none p-0">{rows.map(children)}</ul>;
}

type PagerProps = { page: number; pageSize: number; total: number; onPage: (page: number) => void };

export function Pager({ page, pageSize, total, onPage }: PagerProps) {
  if (total <= pageSize) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center gap-3 pt-6">
      <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Back
      </Button>
      <span aria-live="polite">
        {first} to {last} of {total}
      </span>
      <Button type="button" variant="secondary" disabled={last >= total} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
