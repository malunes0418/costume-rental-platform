"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ChatBubbleIcon } from "@radix-ui/react-icons";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useAuth } from "@/lib/auth";
import { resolveApiAsset } from "@/lib/assets";
import {
  counterpartDisplayName,
  formatActivityStatus,
  type ConversationCostumeSummary,
  type InboxRow
} from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";
import { relativeNotificationTime } from "@/lib/notificationDisplay";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";
const PANEL_WIDTH = 380;
const PANEL_GAP = 12;

function getPanelPosition(trigger: HTMLElement) {
  const rect = trigger.getBoundingClientRect();
  const width = Math.min(PANEL_WIDTH, window.innerWidth - 16);
  const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8);
  const spaceBelow = window.innerHeight - rect.bottom - PANEL_GAP - 8;
  const spaceAbove = rect.top - PANEL_GAP - 8;
  const preferred = Math.min(window.innerHeight * 0.7, 420);
  const openUpward = spaceBelow < 200 && spaceAbove > spaceBelow;
  const maxHeight = Math.max(160, Math.min(preferred, openUpward ? spaceAbove : spaceBelow));
  const top = openUpward ? Math.max(8, rect.top - PANEL_GAP - maxHeight) : rect.bottom + PANEL_GAP;

  return {
    top,
    left,
    width,
    maxHeight
  };
}

function isVendorConsolePath(pathname: string): boolean {
  return pathname === "/vendor" || pathname.startsWith("/vendor/");
}

function previewText(content: string | undefined) {
  if (!content) return "No messages yet";
  const trimmed = content.trim();
  if (!trimmed) return "No messages yet";
  return trimmed;
}

function CostumeThumb({ costume }: { costume: ConversationCostumeSummary | null }) {
  if (!costume) {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <ChatBubbleIcon className="size-3.5" />
      </span>
    );
  }

  const src = costume.primary_image ? resolveApiAsset(costume.primary_image) : "";
  if (src) {
    return <img src={src} alt="" className="size-8 shrink-0 rounded-md object-cover" />;
  }

  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-coral-soft text-[10px] font-bold uppercase text-primary">
      {costume.name.trim().charAt(0) || "C"}
    </span>
  );
}

function MessengerRow({ row, onSelect }: { row: InboxRow; onSelect: () => void }) {
  const unread = row.unread_count > 0;
  const name = counterpartDisplayName(row.counterpart);
  const costumeTitle = row.costume?.name ?? "General";
  const preview = previewText(row.last_message?.content);
  const when = relativeNotificationTime(row.last_message?.created_at ?? row.updated_at);
  const activity = formatActivityStatus(row.counterpart);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={
        unread ? `Conversation with ${name}, ${row.unread_count} unread` : `Conversation with ${name}`
      }
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors sm:px-5",
        unread ? "bg-muted/30" : "bg-transparent",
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
          <p className={cn("truncate text-sm text-foreground", unread ? "font-semibold" : "font-medium text-foreground/80")}>
            {name}
          </p>
          {when ? (
            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{when}</span>
          ) : null}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <CostumeThumb costume={row.costume} />
          <p className="truncate text-xs text-muted-foreground">{costumeTitle}</p>
        </div>
        <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground">{preview}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">{activity}</p>
      </div>
      {unread ? (
        <span
          className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold tabular-nums text-primary-foreground"
        >
          {row.unread_count > 9 ? "9+" : row.unread_count}
        </span>
      ) : null}
    </button>
  );
}

export function MessageCenterButton() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { inbox, totalUnread, selectInboxConversation } = useMessenger();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelPosition, setPanelPosition] = useState({
    top: 0,
    left: 0,
    width: PANEL_WIDTH,
    maxHeight: 420
  });
  const panelId = useId();
  const wasOpenRef = useRef(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const outsideRefs: RefObject<HTMLElement | null>[] = [panelRef, triggerRef];

  useEffect(() => {
    setMounted(true);
  }, []);

  useClickOutside({
    ref: outsideRefs,
    callback: () => setOpen(false)
  });

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    function updatePosition() {
      if (!triggerRef.current) return;
      setPanelPosition(getPanelPosition(triggerRef.current));
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      triggerRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  if (!user || user.role === "ADMIN") return null;

  const inboxHref = isVendorConsolePath(pathname) ? "/vendor/messages" : "/messages";

  function handleSeeAll() {
    setOpen(false);
    router.push(inboxHref);
  }

  function handleSelect(conversationId: number) {
    setOpen(false);
    void selectInboxConversation(conversationId);
  }

  const panel =
    open && mounted ? (
      <div
        ref={panelRef}
        id={panelId}
        data-testid="messenger-popover"
        className={cn("floating-panel fixed z-[200] flex flex-col overflow-hidden animate-fade-up")}
        style={{
          top: panelPosition.top,
          left: panelPosition.left,
          width: panelPosition.width,
          maxHeight: panelPosition.maxHeight,
          animationDuration: "220ms"
        }}
      >
        <div className="relative shrink-0 border-b border-border bg-brand-coral-soft/50 px-5 py-4">
          <div className="pointer-events-none absolute inset-0 notification-panel-glow" aria-hidden="true" />
          <div className="relative">
            <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-primary">House calls</p>
            <p className="font-display text-base font-semibold text-foreground">Messages</p>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto divide-y divide-border bg-card">
          {inbox.length === 0 ? (
            <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
              <div className="rounded-full border border-border bg-muted/30 p-4 text-muted-foreground/25">
                <ChatBubbleIcon className="size-7" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-lg font-semibold text-foreground">Quiet house</p>
                <p className="text-xs text-muted-foreground">No conversations yet.</p>
              </div>
            </div>
          ) : (
            inbox.map((row) => (
              <MessengerRow key={row.id} row={row} onSelect={() => handleSelect(Number(row.id))} />
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-muted/20 px-5 py-3">
          <p className={cn(actionLabelClass, "text-muted-foreground")}>
            {inbox.length} {inbox.length === 1 ? "thread" : "threads"}
            {totalUnread > 0 ? ` · ${totalUnread} unread` : ""}
          </p>
          <button
            type="button"
            onClick={handleSeeAll}
            className={cn(actionLabelClass, "text-primary transition-colors hover:text-primary/80")}
          >
            See all messages
          </button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid="messenger-icon"
        aria-label={totalUnread > 0 ? `Messages (${totalUnread} unread)` : "Messages"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "navbar-utility-btn relative",
          open && "bg-brand-coral-soft text-primary",
          totalUnread > 0 && !open && "text-primary"
        )}
      >
        <ChatBubbleIcon className="size-4" />
        {totalUnread > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold tabular-nums text-primary-foreground ring-2 ring-background"
          >
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        ) : null}
      </button>

      {mounted && panel ? createPortal(panel, document.body) : null}
    </>
  );
}
