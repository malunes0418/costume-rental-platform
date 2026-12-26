"use client";

import { CheckIcon } from "@radix-ui/react-icons";

interface NotificationsHeroProps {
  unreadCount: number;
  totalCount: number;
  markingAll: boolean;
  onMarkAll: () => void;
}

export function NotificationsHero({
  unreadCount,
  totalCount,
  markingAll,
  onMarkAll,
}: NotificationsHeroProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {unreadCount} unread · {totalCount} total
        </p>
      </div>
      <button
        type="button"
        onClick={onMarkAll}
        disabled={markingAll || unreadCount === 0}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CheckIcon className="size-3.5" />
        Mark all read
      </button>
    </header>
  );
}
