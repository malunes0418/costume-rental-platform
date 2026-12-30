"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { CostumeBanner } from "@/components/chat/CostumeBanner";
import { CounterpartMenu } from "@/components/chat/CounterpartMenu";
import { InboxItem } from "@/components/chat/InboxItem";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { ReservationCostumePicker } from "@/components/chat/ReservationCostumePicker";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { CurvedHem } from "@/components/snap/art";
import { EmptyState } from "@/components/snap/EmptyState";
import { ArrowIcon } from "@/components/snap/icons";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { counterpartDisplayName, formatActivityStatus, markConversationRead } from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";
import { useReservationThread } from "@/lib/useReservationThread";
import { cn } from "@/lib/utils";

export type ConversationInboxProps = {
  basePath: "/messages" | "/vendor/messages";
};

const LAYOUT = "shell shell-narrow grid gap-7 pb-6 pt-2 lg:grid-cols-[372px_minmax(0,1fr)] lg:pb-12";

function parsePositiveInt(value: string | null): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function InboxSkeleton() {
  return (
    <div aria-busy="true" className={LAYOUT}>
      <div className="grid content-start gap-2">
        <h1 className="m-0 mb-2 text-[40px] leading-none sm:text-[44px]">Messages</h1>
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-[95px] rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="hidden h-[560px] rounded-3xl lg:block" />
    </div>
  );
}

function Inbox({ basePath }: ConversationInboxProps) {
  const asShop = basePath === "/vendor/messages";
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { inbox, inboxState, refreshInbox, retryInbox, socketConnected } = useMessenger();
  const conversationId = parsePositiveInt(searchParams.get("c"));
  const reservationId = parsePositiveInt(searchParams.get("reservation"));
  const thread = useReservationThread(reservationId, user?.id, basePath);

  useEffect(() => {
    void refreshInbox();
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

  if (!user) return null;

  if (inbox.length === 0 && !conversationId) {
    if (thread.opening || inboxState === "loading") return <InboxSkeleton />;
    if (inboxState === "failed") {
      return (
        <div className="shell shell-narrow pb-12 pt-2">
          <h1 className="m-0 mb-5 text-[40px] leading-none sm:text-[44px]">Messages</h1>
          <LoadFailure message="We couldn't load your messages. Anything sent to you is safe." onRetry={retryInbox} />
        </div>
      );
    }
    return (
      <div className="shell shell-narrow pb-12 pt-2">
        <h1 className="m-0 mb-5 text-[40px] leading-none sm:text-[44px]">Messages</h1>
        <EmptyState
          title="No messages yet"
          action={
            asShop ? null : (
              <Link href="/" className={buttonVariants()}>
                Find a costume
              </Link>
            )
          }
        >
          {asShop
            ? "When a renter asks about a costume, it shows up here."
            : "Ask a shop anything from its costume page. The answers show up here."}
        </EmptyState>
      </div>
    );
  }

  const row = conversationId ? (inbox.find((item) => Number(item.id) === conversationId) ?? null) : null;
  const name = counterpartDisplayName(row?.counterpart);

  return (
    <div className={LAYOUT}>
      <ReservationCostumePicker
        open={thread.costumes.length > 0}
        items={thread.costumes}
        onSelect={thread.pick}
        onClose={thread.dismiss}
      />
      <aside className={cn("min-w-0", conversationId && "hidden lg:block")}>
        <h1 className="m-0 mb-4 text-[40px] leading-none sm:text-[44px]">Messages</h1>
        <div role="list" className="grid gap-1 lg:max-h-[calc(100dvh-220px)] lg:min-h-[480px] lg:content-start lg:overflow-y-auto">
          {inboxState === "failed" ? <LoadFailure message="We couldn't load your other messages." onRetry={retryInbox} /> : null}
          {inbox.map((item) => (
            <InboxItem
              key={item.id}
              row={item}
              userId={user.id}
              active={Number(item.id) === conversationId}
              onOpen={() => router.push(`${basePath}?c=${item.id}`)}
            />
          ))}
        </div>
      </aside>
      {conversationId ? (
        <section
          aria-label={`Chat with ${name}`}
          className="flex h-[calc(100dvh-196px)] min-h-[420px] min-w-0 flex-col gap-4 lg:h-[calc(100dvh-170px)] lg:min-h-[560px]"
        >
          <div className="overflow-hidden rounded-3xl bg-ink text-white">
            <div className="flex items-center gap-1 py-1.5 pl-2 pr-3 lg:pl-3">
              <button
                type="button"
                aria-label="All messages"
                onClick={() => router.push(basePath)}
                className="grid size-11 shrink-0 place-items-center border-0 bg-transparent p-0 lg:hidden"
              >
                <ArrowIcon back className="size-6" />
              </button>
              {row ? (
                <CounterpartMenu counterpart={row.counterpart} className="min-w-0 flex-1">
                  <MessageAvatar
                    name={name}
                    avatarUrl={row.counterpart.avatar_url}
                    isOnline={row.counterpart.is_online}
                    size="md"
                  />
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate leading-tight">{name}</strong>
                    <span className="block truncate text-[15px] leading-tight text-on-ink">
                      {formatActivityStatus(row.counterpart)}
                    </span>
                  </span>
                </CounterpartMenu>
              ) : (
                <strong className="px-2 py-2.5">Your conversation</strong>
              )}
            </div>
            {row?.costume ? <CostumeBanner costume={row.costume} /> : null}
          </div>
          <ConversationThread
            key={conversationId}
            conversationId={conversationId}
            currentUserId={user.id}
            counterpartName={name}
            counterpart={row?.counterpart}
            density="inbox"
            costumeId={row?.costume?.id ?? row?.costume_id ?? null}
            reservationId={reservationId}
            pausePoll={socketConnected}
            placeholder={asShop ? "Write to the renter" : "Write to the shop"}
          />
        </section>
      ) : (
        <div className="hidden min-h-[560px] place-content-center rounded-3xl bg-tile p-10 text-center lg:grid">
          <p className="font-display m-0 text-[30px]">Pick a conversation</p>
        </div>
      )}
    </div>
  );
}

export function ConversationInbox({ basePath }: ConversationInboxProps) {
  return (
    <>
      <CurvedHem tone={basePath === "/vendor/messages" ? "ink" : "coral"} />
      <main>
        <Suspense fallback={<InboxSkeleton />}>
          <Inbox basePath={basePath} />
        </Suspense>
      </main>
    </>
  );
}
