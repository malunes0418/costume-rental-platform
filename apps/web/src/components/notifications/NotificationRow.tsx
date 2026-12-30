"use client";

import Link from "next/link";

import type { Notification } from "@/lib/account";
import { relativeNotificationTime } from "@/lib/notificationDisplay";
import { cn } from "@/lib/utils";

type NotificationRowProps = {
  notification: Notification;
  href: string | null;
  compact?: boolean;
  onOpen: () => void;
};

export function NotificationRow({ notification, href, compact = false, onOpen }: NotificationRowProps) {
  const unread = !notification.is_read;
  const className = cn(
    "block w-full rounded-2xl border-0 text-left no-underline -outline-offset-2",
    compact ? "px-3 py-2.5" : "px-5 py-4",
    unread ? "bg-cream hover:bg-near" : "bg-transparent hover:bg-tile"
  );
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <strong className={compact ? "text-base" : "text-lg"}>
          {notification.title}
          {unread ? <span className="sr-only">, new</span> : null}
        </strong>
        <span className="shrink-0 text-sm text-muted-foreground">
          {relativeNotificationTime(notification.created_at)}
        </span>
      </span>
      <span className={cn("block", compact ? "line-clamp-2 text-[15px]" : "mt-0.5 max-w-[60ch]")}>
        {notification.message}
      </span>
    </>
  );

  return href ? (
    <Link href={href} onClick={onOpen} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={className}>
      {body}
    </button>
  );
}
