"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChatBubbleIcon, ChevronLeftIcon } from "@radix-ui/react-icons";
import { toast } from "sonner";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { CounterpartMenu } from "@/components/chat/CounterpartMenu";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { ReservationCostumePicker } from "@/components/chat/ReservationCostumePicker";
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
import {
  collectReservationPickerCostumes,
  type ReservationPickerCostume
} from "@/lib/reservationChatMeta";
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

function previewText(content: string | undefined) {
  if (!content) return "No messages yet";
  const trimmed = content.trim();
  if (!trimmed) return "No messages yet";
  return trimmed;
}

function InboxSkeleton({ isVendor }: { isVendor: boolean }) {
  return (
    <div className={cn("min-h-screen", !isVendor && "account-page-shell")}>
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 md:pt-8">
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
  const [reservationPicker, setReservationPicker] = useState<{
    bookingId: number;
    costumes: ReservationPickerCostume[];
    as: "renter" | "vendor";
    renterUserId?: number;
  } | null>(null);
  const openedReservationRef = useRef<number | null>(null);
  const inboxCountRef = useRef(inbox.length);
  inboxCountRef.current = inbox.length;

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
    if (!inboxReady || opening || reservationId || conversationId) return;
    if (inbox.length === 0) return;
    const wide =
      typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
    if (inbox.length === 1 || wide) {
      router.replace(`${basePath}?c=${inbox[0].id}`);
    }
  }, [basePath, conversationId, inbox, inboxReady, opening, reservationId, router]);

  const openInboxFromCostume = useCallback(
    async (
      payload: {
        bookingId: number;
        as: "renter" | "vendor";
        renterUserId?: number;
      },
      costume: ReservationPickerCostume
    ) => {
      if (payload.as === "vendor") {
        if (!payload.renterUserId || payload.renterUserId <= 0) {
          throw new Error("Unable to open this conversation.");
        }
        const opened = await openConversation({
          as: "vendor",
          renter_user_id: payload.renterUserId,
          reservation_id: payload.bookingId,
          costume_id: costume.id
        });
        await refreshInbox();
        router.replace(`${basePath}?c=${opened.conversation.id}`);
        return;
      }
      const opened = await openConversation({
        as: "renter",
        vendor_user_id: costume.ownerId,
        reservation_id: payload.bookingId,
        costume_id: costume.id
      });
      await refreshInbox();
      router.replace(`${basePath}?c=${opened.conversation.id}`);
    },
    [basePath, refreshInbox, router]
  );

  useEffect(() => {
    if (!user || !reservationId) {
      setOpening(false);
      if (!reservationId) {
        setReservationPicker(null);
        openedReservationRef.current = null;
      }
      return;
    }
    const vendorOwnerId = user.id;
    if (openedReservationRef.current === reservationId) return;

    let cancelled = false;
    openedReservationRef.current = reservationId;
    setOpening(true);
    setReservationPicker(null);

    function failOpen() {
      openedReservationRef.current = null;
      setReservationPicker(null);
      if (inboxCountRef.current === 0) {
        toast.error("Unable to open this conversation.");
      }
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
          const costumes = collectReservationPickerCostumes(reservation.items, vendorOwnerId);
          if (costumes.length === 0) {
            failOpen();
            return;
          }
          if (costumes.length > 1) {
            if (cancelled) return;
            setReservationPicker({
              bookingId,
              costumes,
              as: "vendor",
              renterUserId
            });
            return;
          }
          await openInboxFromCostume({ bookingId, as: "vendor", renterUserId }, costumes[0]);
          return;
        }

        const rows = await myReservations();
        if (cancelled) return;
        const reservation = rows.find((row) => Number(row.id) === reservationId);
        const bookingId = Number(reservation?.id);
        if (!reservation || !Number.isFinite(bookingId) || bookingId <= 0) {
          failOpen();
          return;
        }
        const costumes = collectReservationPickerCostumes(reservation.items);
        if (costumes.length === 0) {
          failOpen();
          return;
        }
        if (costumes.length > 1) {
          if (cancelled) return;
          setReservationPicker({ bookingId, costumes, as: "renter" });
          return;
        }
        await openInboxFromCostume({ bookingId, as: "renter" }, costumes[0]);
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
  }, [basePath, isVendor, openInboxFromCostume, reservationId, router, user]);

  const selectedRow = useMemo(
    () => (conversationId ? inbox.find((row) => Number(row.id) === conversationId) ?? null : null),
    [conversationId, inbox]
  );

  const emptyCopy = isVendor
    ? "Inquiries from renters will show up here."
    : "Browse costumes to message a house.";

  async function handleReservationCostumePicked(costumeId: number) {
    const pending = reservationPicker;
    if (!pending) return;
    const costume = pending.costumes.find((item) => item.id === costumeId);
    setReservationPicker(null);
    if (!costume) return;
    try {
      await openInboxFromCostume(pending, costume);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to open this conversation.");
      router.replace(basePath);
    }
  }

  if (!user) return null;

  return (
    <div className={cn("min-h-screen", !isVendor && "account-page-shell")}>
      <ReservationCostumePicker
        open={Boolean(reservationPicker)}
        items={reservationPicker?.costumes ?? []}
        onSelect={(costumeId) => void handleReservationCostumePicked(costumeId)}
        onClose={() => {
          setReservationPicker(null);
          openedReservationRef.current = null;
          router.replace(basePath);
        }}
      />
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 md:pt-8">
        <header className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-card px-5 py-5 sm:px-6 sm:py-6">
          <div
            className="pointer-events-none absolute inset-0 notifications-hero-glow"
            aria-hidden="true"
          />
          <div className="relative max-w-xl space-y-3">
            <p className="animate-fade-up text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
              {isVendor ? "House · Call board" : "Your account · House calls"}
            </p>
            <h1 className="animate-fade-up-delay-1 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Messages
            </h1>
            <p className="animate-fade-up-delay-2 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              {isVendor
                ? "Questions about looks and bookings land here — one thread per costume."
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
                        <p className="mt-1 truncate text-xs text-muted-foreground">{preview}</p>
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
                  <div className="panel-card flex h-[min(70vh,40rem)] min-h-[24rem] flex-col overflow-hidden shadow-coral">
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
                            <h2 className="truncate font-display text-xl font-semibold text-foreground md:text-2xl">
                              {counterpartDisplayName(selectedRow.counterpart)}
                            </h2>
                            <p className="truncate text-xs text-muted-foreground">
                              {formatActivityStatus(selectedRow.counterpart)}
                            </p>
                          </div>
                        </CounterpartMenu>
                      </header>
                    ) : (
                      <header className="border-b border-border px-4 py-3">
                        <h2 className="font-display text-xl font-semibold text-foreground md:text-2xl">Conversation</h2>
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
