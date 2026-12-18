"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Skeleton } from "@/components/ui/skeleton";

export type AdminDataTableColumn<T> = {
  key: string;
  header: ReactNode;
  className?: string;
  headerClassName?: string;
  cell: (row: T) => ReactNode;
};

type AdminDataTableProps<T> = {
  columns: AdminDataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  selectedKeys?: Set<string | number>;
  onToggleSelect?: (row: T) => void;
  onToggleSelectAll?: () => void;
  selectable?: boolean;
  className?: string;
  footer?: ReactNode;
};

export function AdminDataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  onRetry,
  emptyTitle = "No results",
  emptyDescription,
  onRowClick,
  selectedKeys,
  onToggleSelect,
  onToggleSelectAll,
  selectable,
  className,
  footer,
}: AdminDataTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error && rows.length === 0) {
    return <LoadFailure message={error} onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-xl border border-border bg-card px-6 py-16">
        <p className="font-display text-2xl font-semibold text-foreground">{emptyTitle}</p>
        {emptyDescription ? (
          <p className="max-w-[62ch] text-sm text-muted-foreground">{emptyDescription}</p>
        ) : null}
      </div>
    );
  }

  const allSelected = selectable && rows.length > 0 && rows.every((row) => selectedKeys?.has(rowKey(row)));

  return (
    <div className="space-y-3">
      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-sm text-foreground">{error}</p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="text-xs font-semibold uppercase tracking-widest text-primary"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            <tr>
              {selectable ? (
                <th className="w-10 p-4">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={!!allSelected}
                    onChange={() => onToggleSelectAll?.()}
                    className="size-5 accent-[var(--primary)]"
                  />
                </th>
              ) : null}
              {columns.map((col) => (
                <th key={col.key} className={cn("p-4 font-medium", col.headerClassName)}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => {
              const key = rowKey(row);
              const selected = selectedKeys?.has(key);
              return (
                <tr
                  key={key}
                  className={cn(
                    "transition-colors hover:bg-muted/30",
                    onRowClick && "cursor-pointer",
                    selected && "bg-primary/5"
                  )}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={() => onRowClick?.(row)}
                  onKeyDown={(event) => {
                    if (!onRowClick || event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onRowClick(row);
                    }
                  }}
                >
                  {selectable ? (
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select row ${key}`}
                        checked={!!selected}
                        onChange={() => onToggleSelect?.(row)}
                        className="size-5 accent-[var(--primary)]"
                      />
                    </td>
                  ) : null}
                  {columns.map((col) => (
                    <td key={col.key} className={cn("p-4", col.className)}>
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {footer ? <div className="border-t border-border px-4 py-3">{footer}</div> : null}
    </div>
    </div>
  );
}
