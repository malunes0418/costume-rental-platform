"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { CostumeBanner } from "@/components/chat/CostumeBanner";
import { CounterpartMenu } from "@/components/chat/CounterpartMenu";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { useAuth } from "@/lib/auth";
import { formatActivityStatus } from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";

const nothingToWatch = () => () => undefined;

/** Chats that stay open at the bottom of a wide screen while you browse. */
export function MessengerDock() {
  const { user } = useAuth();
  const { dock, inbox, closeThread, minimizeThread, expandThread, socketConnected } = useMessenger();
  const inBrowser = useSyncExternalStore(nothingToWatch, () => true, () => false);

  if (!inBrowser || !user || user.role === "ADMIN" || dock.length === 0) return null;

  const iconButton = "grid size-11 shrink-0 place-items-center rounded-full border-0 bg-transparent p-0 text-lg text-inherit hover:bg-ink-soft";

  return createPortal(
    <div
      className="pointer-events-none fixed bottom-0 right-0 z-[200] hidden flex-row items-end justify-end gap-3 px-5 lg:flex"
      role="complementary"
      aria-label="Open chats"
    >
      {dock.map((item) => {
        const unread = inbox.find((row) => Number(row.id) === Number(item.conversationId))?.unread_count ?? 0;

        if (!item.expanded) {
          return (
            <button
              key={item.conversationId}
              type="button"
              onClick={() => expandThread(item.conversationId)}
              className="pointer-events-auto mb-4 flex max-w-[240px] items-center gap-2.5 rounded-full border-0 bg-ink py-2 pl-2 pr-5 text-left font-bold text-white shadow-[var(--shadow-pop)] hover:bg-ink-soft"
              aria-label={`Open chat with ${item.counterpartName}${unread > 0 ? `, ${unread} new` : ""}`}
            >
              <MessageAvatar
                name={item.counterpartName}
                avatarUrl={item.counterpart?.avatar_url}
                isOnline={item.counterpart?.is_online}
                size="sm"
              />
              <span className="truncate">{item.counterpartName}</span>
              {unread > 0 ? (
                <span aria-hidden="true" className="grid h-6 min-w-6 place-items-center rounded-full bg-coral px-1.5 text-[13px] text-ink">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </button>
          );
        }

        return (
          <div
            key={item.conversationId}
            className="pointer-events-auto flex h-[min(520px,calc(100dvh-90px))] w-[350px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-[var(--shadow-pop)]"
          >
            <header className="flex items-center gap-0.5 bg-ink py-2 pl-3 pr-2 text-white">
              {item.counterpart ? (
                <CounterpartMenu counterpart={item.counterpart} className="min-w-0 flex-1">
                  <MessageAvatar
                    name={item.counterpartName}
                    avatarUrl={item.counterpart.avatar_url}
                    isOnline={item.counterpart.is_online}
                    size="md"
                  />
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate leading-tight">{item.counterpartName}</strong>
                    <span className="block truncate text-sm leading-tight text-on-ink">
                      {formatActivityStatus(item.counterpart)}
                    </span>
                  </span>
                </CounterpartMenu>
              ) : (
                <strong className="min-w-0 flex-1 truncate px-1">{item.counterpartName}</strong>
              )}
              <button type="button" aria-label="Minimize" className={iconButton} onClick={() => minimizeThread(item.conversationId)}>
                −
              </button>
              <button type="button" aria-label="Close" className={iconButton} onClick={() => closeThread(item.conversationId)}>
                ×
              </button>
            </header>
            {item.costume ? <CostumeBanner costume={item.costume} compact /> : null}
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <ConversationThread
                conversationId={item.conversationId}
                currentUserId={user.id}
                counterpartName={item.counterpartName}
                counterpart={item.counterpart}
                density="dock"
                costumeId={item.costume?.id ?? null}
                reservationId={item.reservationId}
                pausePoll={socketConnected}
              />
            </div>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
