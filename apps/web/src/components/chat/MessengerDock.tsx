"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { CostumeBanner } from "@/components/chat/CostumeBanner";
import { CounterpartMenu } from "@/components/chat/CounterpartMenu";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { formatActivityStatus } from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export function MessengerDock() {
  const { user } = useAuth();
  const {
    dock,
    inbox,
    closeThread,
    minimizeThread,
    expandThread,
    socketConnected
  } = useMessenger();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  if (!user || user.role === "ADMIN") return null;
  if (dock.length === 0) return null;

  const dockUi = (
    <div
      className="pointer-events-auto fixed bottom-0 right-0 z-[200] hidden flex-row items-end justify-end gap-3 p-4 lg:flex"
      role="complementary"
      aria-label="Messages"
    >
      {dock.map((item) => {
        const unread =
          inbox.find((row) => Number(row.id) === Number(item.conversationId))?.unread_count ?? 0;

        if (!item.expanded) {
          return (
            <button
              key={item.conversationId}
              type="button"
              onClick={() => expandThread(item.conversationId)}
              className={cn(
                "relative flex max-w-[220px] items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-left shadow-coral",
                "text-sm font-medium text-foreground transition-colors hover:bg-muted"
              )}
              aria-label={
                unread > 0
                  ? `Open chat with ${item.counterpartName}, ${unread} unread`
                  : `Open chat with ${item.counterpartName}`
              }
            >
              <MessageAvatar
                name={item.counterpartName}
                avatarUrl={item.counterpart?.avatar_url}
                isOnline={item.counterpart?.is_online}
                size="sm"
              />
              <span className="truncate">{item.counterpartName}</span>
              {unread > 0 ? (
                <span
                  aria-hidden="true"
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold tabular-nums text-primary-foreground"
                >
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </button>
          );
        }

        return (
          <div
            key={item.conversationId}
            className="flex h-[420px] w-[280px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-coral"
          >
            <header className="flex items-center gap-1 border-b border-border px-2 py-2">
              {item.counterpart ? (
                <CounterpartMenu counterpart={item.counterpart} className="min-w-0 flex-1">
                  <MessageAvatar
                    name={item.counterpartName}
                    avatarUrl={item.counterpart.avatar_url}
                    isOnline={item.counterpart.is_online}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-foreground">
                      {item.counterpartName}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {formatActivityStatus(item.counterpart)}
                    </p>
                  </div>
                </CounterpartMenu>
              ) : (
                <p className="min-w-0 flex-1 truncate px-1 font-display text-sm font-semibold text-foreground">
                  {item.counterpartName}
                </p>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className={actionLabelClass}
                aria-label="Minimize"
                onClick={() => minimizeThread(item.conversationId)}
              >
                ─
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className={actionLabelClass}
                aria-label="Close"
                onClick={() => closeThread(item.conversationId)}
              >
                ✕
              </Button>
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
    </div>
  );

  return createPortal(dockUi, document.body);
}
