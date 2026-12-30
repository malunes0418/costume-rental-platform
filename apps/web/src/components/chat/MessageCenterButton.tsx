"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/auth";
import { counterpartDisplayName, type InboxRow } from "@/lib/conversations";
import { useMessenger } from "@/lib/MessengerContext";
import { relativeNotificationTime } from "@/lib/notificationDisplay";
import { cn } from "@/lib/utils";

function MessengerRow({ row, onSelect }: { row: InboxRow; onSelect: () => void }) {
  const unread = row.unread_count > 0;
  const name = counterpartDisplayName(row.counterpart);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={unread ? `Conversation with ${name}, ${row.unread_count} unread` : `Conversation with ${name}`}
      className={cn(
        "grid w-full grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-2xl border-0 p-2 text-left -outline-offset-2",
        unread ? "bg-cream hover:bg-near" : "bg-transparent hover:bg-tile"
      )}
    >
      <MessageAvatar
        name={name}
        avatarUrl={row.counterpart.avatar_url}
        isOnline={row.counterpart.is_online}
        size="lg"
      />
      <span className="min-w-0">
        <span className="flex justify-between gap-2">
          <strong className="truncate">{name}</strong>
          <span className="shrink-0 text-sm text-muted-foreground">
            {relativeNotificationTime(row.last_message?.created_at ?? row.updated_at)}
          </span>
        </span>
        <span className="block truncate text-[15px] text-muted-foreground">
          {row.last_message?.content?.trim() || "No messages yet"}
        </span>
      </span>
    </button>
  );
}

/** "Messages, 2" in the header. Opens the latest conversations without leaving the page. */
export function MessageCenterButton({ className }: { className?: string }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const { inbox, inboxState, retryInbox, totalUnread, selectInboxConversation } = useMessenger();
  const [open, setOpen] = useState(false);

  if (!user || user.role === "ADMIN") return null;

  const inboxHref = pathname === "/vendor" || pathname.startsWith("/vendor/") ? "/vendor/messages" : "/messages";
  const onInbox = pathname === inboxHref;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-testid="messenger-icon"
        aria-label={totalUnread > 0 ? `Messages, ${totalUnread} unread` : "Messages"}
        className={cn(
          "inline-flex min-h-11 items-center whitespace-nowrap border-0 bg-transparent p-0 font-semibold text-inherit underline-offset-[5px] hover:underline",
          onInbox && "underline",
          className
        )}
      >
        Messages{totalUnread > 0 ? `, ${totalUnread > 9 ? "9+" : totalUnread}` : ""}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        data-testid="messenger-popover"
        aria-label="Messages"
        className="w-[min(380px,calc(100vw-24px))] p-3"
      >
        <div className="flex items-center justify-between px-2">
          <h2 className="m-0 text-2xl">Messages</h2>
          <Link href={inboxHref} onClick={() => setOpen(false)} className="text-link">
            See all
          </Link>
        </div>
        <div className="mt-1 grid max-h-[min(420px,60vh)] gap-1 overflow-y-auto">
          {inboxState === "loading" ? (
            <p className="m-0 px-2 py-4 text-muted-foreground">Loading</p>
          ) : inboxState === "failed" ? (
            <div role="alert" className="px-2 py-3">
              <p className="m-0">Your messages didn&apos;t load.</p>
              <button type="button" onClick={retryInbox} className="text-link border-0 bg-transparent p-0">
                Try again
              </button>
            </div>
          ) : inbox.length === 0 ? (
            <p className="m-0 px-2 py-4 text-muted-foreground">No conversations yet.</p>
          ) : (
            inbox.map((row) => (
              <MessengerRow
                key={row.id}
                row={row}
                onSelect={() => {
                  setOpen(false);
                  void selectInboxConversation(Number(row.id));
                }}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
