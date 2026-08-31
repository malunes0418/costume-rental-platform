"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { ConversationThread } from "@/components/chat/ConversationThread";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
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
    clearThreadTag,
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
      className="pointer-events-auto fixed bottom-0 right-0 z-[200] flex flex-row items-end justify-end gap-3 p-4"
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
                "relative flex max-w-[220px] items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-left shadow-coral",
                "text-sm font-medium text-foreground transition-colors hover:bg-muted"
              )}
              aria-label={
                unread > 0
                  ? `Open chat with ${item.counterpartName}, ${unread} unread`
                  : `Open chat with ${item.counterpartName}`
              }
            >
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
            className="flex h-[400px] w-[280px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-coral"
          >
            <header className="flex items-center gap-2 border-b border-border px-3 py-2">
              <p className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-foreground">
                {item.counterpartName}
              </p>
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
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <ConversationThread
                conversationId={item.conversationId}
                currentUserId={user.id}
                counterpartName={item.counterpartName}
                density="dock"
                tagCostumeId={item.costumeId}
                tagReservationId={item.reservationId}
                onClearTag={() => clearThreadTag(item.conversationId)}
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
