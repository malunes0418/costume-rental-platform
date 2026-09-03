"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChatBubbleIcon, ChevronLeftIcon } from "@radix-ui/react-icons";
import { toast } from "sonner";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { CounterpartMenu } from "@/components/chat/CounterpartMenu";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { myReservations } from "@/lib/account";
import { useAuth } from "@/lib/auth";
import {
  counterpartDisplayName,
  formatActivityStatus,
  markConversationRead,
  openConversation
} from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";
import { relativeNotificationTime } from "@/lib/notificationDisplay";
import { cn } from "@/lib/utils";
import { listVendorReservations } from "@/lib/vendor";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export type ConversationInboxProps = {
  basePath: "/messages" | "/vendor/messages";
};

function parsePositiveInt(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function vendorUserIdFromReservation(reservation: {
  items?: Array<{
    Costume?: { owner_id?: number | null; owner?: { id: number } };
  }>;
}): number | null {
  const costume = reservation.items?.[0]?.Costume;
  const raw = costume?.owner?.id ?? costume?.owner_id;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function previewText(content: string | undefined) {
  if (!content) return "No messages yet";
  const trimmed = content.trim();
  if (!trimmed) return "No messages yet";
  return trimmed;
}

function InboxSkeleton({ isVendor }: { isVendor: boolean }) {
  return (
    <div className={cn("min-h-screen", !isVendor && "account-page-shell")}>
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-10">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="mt-4 h-10 w-56" />
        <Skeleton className="mt-3 h-4 w-full max-w-md" />
        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
          <div className="panel-card divide-y divide-border overflow-hidden">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="space-y-2 px-5 py-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-[70vh] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function ConversationInboxInner({ basePath }: ConversationInboxProps) {
  const isVendor = basePath === "/vendor/messages";
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { inbox, refreshInbox, socketConnected } = useMessenger();

  const conversationId = parsePositiveInt(searchParams.get("c"));
  const reservationId = parsePositiveInt(searchParams.get("reservation"));

  const [opening, setOpening] = useState(Boolean(reservationId));
  const [inboxReady, setInboxReady] = useState(inbox.length > 0);
  const openedReservationRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void refreshInbox().finally(() => {
      if (!cancelled) setInboxReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshInbox]);

  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    void markConversationRead(conversationId)
      .then(() => {
        if (!cancelled) return refreshInbox();
      })
      .catch(() => {
        // Keep the last inbox snapshot if mark-read fails.
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, refreshInbox]);

  useEffect(() => {
    if (!user || !reservationId) {
      setOpening(false);
      return;
    }
    if (openedReservationRef.current === reservationId) return;

    let cancelled = false;
    openedReservationRef.current = reservationId;
    setOpening(true);

    function failOpen() {
      openedReservationRef.current = null;
      toast.error("Unable to open this conversation.");
      router.replace(basePath);
    }

    async function openFromReservation() {
      try {
        if (isVendor) {
          const rows = await listVendorReservations();
          if (cancelled) return;
          const reservation = rows.find((row) => Number(row.id) === reservationId);
          const renterUserId = Number(reservation?.user_id);
          const bookingId = Number(reservation?.id);
          if (!reservation || !Number.isFinite(renterUserId) || renterUserId <= 0 || !Number.isFinite(bookingId) || bookingId <= 0) {
            failOpen();
            return;
          }
          const opened = await openConversation({
            as: "vendor",
            renter_user_id: renterUserId,
            reservation_id: bookingId
          });
          if (cancelled) return;
          await refreshInbox();
          if (cancelled) return;
          router.replace(`${basePath}?c=${opened.conversation.id}`);
          return;
        }

        const rows = await myReservations();
        if (cancelled) return;
        const reservation = rows.find((row) => Number(row.id) === reservationId);
        const vendorUserId = reservation ? vendorUserIdFromReservation(reservation) : null;
        const bookingId = Number(reservation?.id);
        if (!reservation || !vendorUserId || !Number.isFinite(bookingId) || bookingId <= 0) {
          failOpen();
          return;
        }
        const opened = await openConversation({
          as: "renter",
          vendor_user_id: vendorUserId,
          reservation_id: bookingId
        });
        if (cancelled) return;
        await refreshInbox();
        if (cancelled) return;
        router.replace(`${basePath}?c=${opened.conversation.id}`);
      } catch {
        if (cancelled) return;
        failOpen();
      } finally {
        if (!cancelled) setOpening(false);
      }
    }

    void openFromReservation();
    return () => {
      cancelled = true;
      openedReservationRef.current = null;
    };
  }, [basePath, isVendor, refreshInbox, reservationId, router, user]);

  const selectedRow = useMemo(
    () => (conversationId ? inbox.find((row) => Number(row.id) === conversationId) ?? null : null),
    [conversationId, inbox]
  );

  const emptyCopy = isVendor
    ? "Inquiries from renters will show up here."
    : "Browse costumes to message a house.";

  if (!user) return null;

  return (
    <div className={cn("min-h-screen", !isVendor && "account-page-shell")}>
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-10">
        <header className="relative mb-10 overflow-hidden rounded-2xl border border-border bg-card px-6 py-8 sm:px-8 sm:py-10">
          <div
            className="pointer-events-none absolute inset-0 notifications-hero-glow"
            aria-hidden="true"
          />
          <div className="relative max-w-xl space-y-3">
            <p className="animate-fade-up text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
              {isVendor ? "House · Call board" : "Your account · House calls"}
            </p>
            <h1 className="animate-fade-up-delay-1 font-display text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
              Messages
            </h1>
            <p className="animate-fade-up-delay-2 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              {isVendor
                ? "Questions about looks and bookings land here — one thread per renter."
                : "Talk with costume houses about looks, fittings, and bookings."}
            </p>
          </div>
        </header>

        {(opening || !inboxReady) && inbox.length === 0 && !conversationId ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
            <div className="panel-card divide-y divide-border overflow-hidden">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="space-y-2 px-5 py-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-[70vh] w-full rounded-xl" />
          </div>
        ) : inbox.length === 0 && !conversationId ? (
          <div className="panel-card flex flex-col items-center gap-6 px-8 py-20 text-center animate-fade-up">
            <div className="rounded-full border border-border bg-brand-gold-soft/50 p-5 text-accent-foreground/40">
              <ChatBubbleIcon className="size-10" />
            </div>
            <div className="max-w-sm space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">
                Quiet house
              </p>
              <p className="font-display text-2xl font-semibold text-foreground">No conversations yet</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{emptyCopy}</p>
            </div>
            {!isVendor ? (
              <Link
                href="/"
                className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}
              >
                Browse costumes
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)] animate-fade-up-delay-1">
            <aside
              className={cn(
                "panel-card overflow-hidden shadow-coral-hover",
                conversationId ? "hidden lg:block" : "block"
              )}
            >
              <div className="border-b border-border bg-muted/25 px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Threads · {inbox.length}
                </p>
              </div>
              <div className="divide-y divide-border" role="list">
                {inbox.map((row) => {
                  const unread = row.unread_count > 0;
                  const isActive = Number(row.id) === conversationId;
                  const name = counterpartDisplayName(row.counterpart);
                  const costumeTitle = row.costume?.name ?? "General";
                  const preview = previewText(row.last_message?.content);
                  const when = relativeNotificationTime(row.last_message?.created_at ?? row.updated_at);
                  const activity = formatActivityStatus(row.counterpart);

                  return (
                    <button
                      key={row.id}
                      type="button"
                      role="listitem"
                      onClick={() => router.push(`${basePath}?c=${row.id}`)}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={
                        unread ? `Conversation with ${name}, ${row.unread_count} unread` : `Conversation with ${name}`
                      }
                      className={cn(
                        "group flex w-full items-start gap-3 px-5 py-4 text-left transition-colors",
                        isActive && "bg-brand-coral-soft/40",
                        !isActive && unread && "bg-muted/30",
                        !isActive && !unread && "bg-transparent",
                        "hover:bg-muted/45"
                      )}
                    >
                      <MessageAvatar
                        name={name}
                        avatarUrl={row.counterpart.avatar_url}
                        isOnline={row.counterpart.is_online}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <p
                            className={cn(
                              "truncate text-sm text-foreground",
                              unread ? "font-semibold" : "font-medium text-foreground/80"
                            )}
                          >
                            {name}
                          </p>
                          {when ? (
                            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{when}</span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{costumeTitle}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{preview}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{activity}</p>
                      </div>
                      {unread ? (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold tabular-nums text-primary-foreground"
                        >
                          {row.unread_count > 9 ? "9+" : row.unread_count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className={cn(!conversationId && "hidden lg:block")}>
              {conversationId ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => router.push(basePath)}
                    className={cn(
                      "inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground lg:hidden",
                      actionLabelClass
                    )}
                  >
                    <ChevronLeftIcon className="size-3.5" />
                    All messages
                  </button>
                  <div className="panel-card flex min-h-[70vh] flex-col overflow-hidden shadow-coral">
                    {selectedRow ? (
                      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                        <CounterpartMenu counterpart={selectedRow.counterpart} className="min-w-0 flex-1">
                          <MessageAvatar
                            name={counterpartDisplayName(selectedRow.counterpart)}
                            avatarUrl={selectedRow.counterpart.avatar_url}
                            isOnline={selectedRow.counterpart.is_online}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <h1 className="truncate font-display text-xl font-semibold text-foreground md:text-2xl">
                              {counterpartDisplayName(selectedRow.counterpart)}
                            </h1>
                            <p className="truncate text-xs text-muted-foreground">
                              {formatActivityStatus(selectedRow.counterpart)}
                            </p>
                          </div>
                        </CounterpartMenu>
                      </header>
                    ) : (
                      <header className="border-b border-border px-4 py-3">
                        <h1 className="font-display text-xl font-semibold text-foreground md:text-2xl">Conversation</h1>
                      </header>
                    )}
                    <ConversationThread
                      key={conversationId}
                      conversationId={conversationId}
                      currentUserId={user.id}
                      counterpartName={counterpartDisplayName(selectedRow?.counterpart, "Conversation")}
                      counterpart={selectedRow?.counterpart}
                      density="inbox"
                      costume={selectedRow?.costume ?? null}
                      costumeId={selectedRow?.costume?.id ?? selectedRow?.costume_id ?? null}
                      reservationId={reservationId}
                      pausePoll={socketConnected}
                    />
                  </div>
                </div>
              ) : (
                <div className="panel-card flex min-h-[70vh] flex-col items-center justify-center gap-3 px-8 py-20 text-center">
                  <div className="rounded-full border border-border bg-muted/40 p-5 text-muted-foreground/40">
                    <ChatBubbleIcon className="size-8" />
                  </div>
                  <p className="font-display text-2xl font-semibold text-foreground">Select a conversation</p>
                  <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                    Choose a thread from the list to keep chatting.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ConversationInbox({ basePath }: ConversationInboxProps) {
  const isVendor = basePath === "/vendor/messages";
  return (
    <Suspense fallback={<InboxSkeleton isVendor={isVendor} />}>
      <ConversationInboxInner basePath={basePath} />
    </Suspense>
  );
}
