"use client";

import Link from "next/link";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { NotificationRow } from "@/components/notifications/NotificationRow";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { notificationHref } from "@/lib/notificationDisplay";
import { useNotifications } from "@/lib/useNotifications";

export default function NotificationsPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { items, unread, isLoading, error, markRead, markAllRead, reload } = useNotifications();

  if (!user && !isAuthLoading) {
    return <LoginFirst title="Log in to see your news" next="/notifications" />;
  }

  return (
    <>
      <Stage
        title={unread ? `${unread} new` : "Your news"}
        lead="Payments, deliveries and answers from shops."
        size="medium"
        live
      >
        {unread ? (
          <Button
            variant="ink"
            onClick={() => markAllRead().catch(() => toast.error("That didn't work. Try again."))}
          >
            Mark all as read
          </Button>
        ) : null}
      </Stage>
      <main className="shell shell-narrow pb-16 pt-3">
        {isLoading || isAuthLoading ? (
          <div className="grid gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-[84px] rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <LoadFailure message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState
            title="Nothing yet"
            action={
              <Link href="/" className={buttonVariants()}>
                Find a costume
              </Link>
            }
          >
            Rent something and we&apos;ll tell you every time it moves.
          </EmptyState>
        ) : (
          <div className="grid max-w-4xl gap-1.5">
            {items.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                href={notificationHref(notification.type, user?.vendor_status === "APPROVED")}
                onOpen={() => void markRead(notification)}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
