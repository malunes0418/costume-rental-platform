"use client";

import Link from "next/link";
import { useState } from "react";

import { NotificationRow } from "@/components/notifications/NotificationRow";
import { BellIcon } from "@/components/snap/icons";
import type { HeaderTone } from "@/components/snap/SnapHeader";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/auth";
import { notificationHref } from "@/lib/notificationDisplay";
import { useNotifications } from "@/lib/useNotifications";
import { cn } from "@/lib/utils";

export function NotificationBell({ tone = "coral" }: { tone?: HeaderTone }) {
  const { user } = useAuth();
  const { items, unread, isLoading, error, markRead, reload } = useNotifications();
  const [open, setOpen] = useState(false);
  if (!user) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className={cn(
          "relative grid size-11 place-items-center rounded-full border-0 bg-transparent",
          tone === "coral" ? "hover:bg-coral-hover" : "hover:bg-ink-soft"
        )}
      >
        <BellIcon />
        {unread ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold",
              tone === "coral" ? "bg-ink text-white" : "bg-gold text-ink"
            )}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} aria-label="Notifications" className="w-[min(380px,calc(100vw-24px))] p-3">
        <div className="flex items-center justify-between px-3">
          <h2 className="m-0 text-2xl">News</h2>
          <Link href="/notifications" onClick={() => setOpen(false)} className="text-link">
            See all
          </Link>
        </div>
        <div className="mt-1 grid max-h-[min(420px,60vh)] gap-1 overflow-y-auto">
          {isLoading ? (
            <p className="m-0 px-3 py-4 text-muted-foreground">Loading</p>
          ) : error ? (
            <div role="alert" className="px-3 py-3">
              <p className="m-0">Your news didn&apos;t load.</p>
              <button type="button" onClick={reload} className="text-link border-0 bg-transparent p-0">
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="m-0 px-3 py-4 text-muted-foreground">Nothing new. We&apos;ll tell you when a rental moves.</p>
          ) : (
            items.slice(0, 8).map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                href={notificationHref(notification.type, user) ?? "/notifications"}
                compact
                onOpen={() => {
                  setOpen(false);
                  void markRead(notification);
                }}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
