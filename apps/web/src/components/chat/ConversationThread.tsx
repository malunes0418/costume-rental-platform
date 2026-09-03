"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CostumeBanner } from "@/components/chat/CostumeBanner";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { TypingDots } from "@/components/chat/TypingDots";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MESSAGE_MAX_LENGTH,
  type ConversationCostumeSummary,
  type ConversationCounterpart
} from "@/lib/conversations";
import { useTypingEmitter } from "@/lib/MessengerContext";
import { useConversationThread } from "@/lib/useConversationThread";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export type ConversationThreadProps = {
  conversationId: number;
  currentUserId: number;
  counterpartName: string;
  density: "dock" | "inbox";
  costume?: ConversationCostumeSummary | null;
  counterpart?: ConversationCounterpart | null;
  costumeId?: number | null;
  reservationId?: number | null;
  pausePoll?: boolean;
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export function ConversationThread({
  conversationId,
  currentUserId,
  counterpartName,
  density,
  costume,
  counterpart,
  costumeId,
  reservationId,
  pausePoll
}: ConversationThreadProps) {
  const { messages, loading, loadError, sendError, sending, send, retryLoad, counterpartTyping } =
    useConversationThread(conversationId, { pausePoll: pausePoll ?? false });
  const { onDraftChange, onBlur } = useTypingEmitter(conversationId);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  const lastMessageId = messages[messages.length - 1]?.id;
  const sendCostumeId = costume?.id ?? costumeId;
  const typingName = counterpart?.name?.trim() || counterpartName;

  useEffect(() => {
    const node = logRef.current;
    if (!node || !stickToBottomRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [lastMessageId, density, counterpartTyping]);

  async function handleSend() {
    const failed = await send(draft, {
      costume_id: sendCostumeId ?? undefined,
      reservation_id: reservationId ?? undefined
    });
    if (failed === null) {
      setDraft("");
      onDraftChange("");
      stickToBottomRef.current = true;
      return;
    }
    setDraft(failed);
    toast.error("Unable to send message.");
  }

  const canSend = draft.trim().length > 0 && draft.trim().length <= MESSAGE_MAX_LENGTH && !sending;
  const composerDisabled = sending || loading;

  const composer = (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) return;
        void handleSend();
      }}
    >
      {density === "dock" ? (
        <Input
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="Write a message…"
          disabled={composerDisabled}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            onDraftChange(next);
          }}
          onBlur={onBlur}
          aria-label="Message"
          data-testid="messenger-composer"
        />
      ) : (
        <textarea
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="Write a message…"
          disabled={composerDisabled}
          rows={3}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            onDraftChange(next);
          }}
          onBlur={onBlur}
          aria-label="Message"
          data-testid="messenger-composer"
          className="min-h-20 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50"
        />
      )}
      {sendError ? <p className="text-xs text-destructive">{sendError}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {draft.trim().length}/{MESSAGE_MAX_LENGTH}
        </p>
        <Button type="submit" size="sm" className={actionLabelClass} disabled={!canSend} data-testid="messenger-send">
          {sending ? "Sending…" : "Send"}
        </Button>
      </div>
    </form>
  );

  const log = (
    <div
      ref={logRef}
      role="log"
      aria-live="polite"
      onScroll={(event) => {
        const node = event.currentTarget;
        stickToBottomRef.current = node.scrollTop + node.clientHeight >= node.scrollHeight - 80;
      }}
      className={cn("space-y-2 overflow-y-auto", density === "dock" ? "min-h-0 flex-1" : "min-h-64 flex-1")}
    >
      {loading && messages.length === 0 ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-3/4 rounded-xl" />
          <Skeleton className="ml-auto h-10 w-2/3 rounded-xl" />
        </div>
      ) : null}

      {!loading && messages.length === 0 && !loadError ? (
        <p className="text-sm text-muted-foreground">No messages yet. Say hello to {counterpartName}.</p>
      ) : null}

      {messages.map((message) => {
        const mine = Number(message.sender_id) === Number(currentUserId);
        return (
          <div key={message.id} className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
            {!mine ? (
              <MessageAvatar
                name={typingName}
                avatarUrl={counterpart?.avatar_url}
                isOnline={counterpart?.is_online}
                size="sm"
              />
            ) : null}
            <div
              className={cn(
                "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed",
                mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
              )}
            >
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
              <p className={cn("mt-1 text-[10px] uppercase tracking-widest", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                {formatTime(message.created_at)}
              </p>
            </div>
          </div>
        );
      })}

      {counterpartTyping ? (
        <TypingDots name={typingName} avatarUrl={counterpart?.avatar_url} isOnline={counterpart?.is_online} />
      ) : null}
    </div>
  );

  const loadErrorBar = (
    <div className="flex items-center justify-between gap-3">
      <p className={cn("text-destructive", density === "dock" ? "text-xs" : "text-sm")}>{loadError}</p>
      <Button type="button" variant="outline" size="sm" className={actionLabelClass} onClick={retryLoad}>
        Retry
      </Button>
    </div>
  );

  if (density === "dock") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {loadError ? loadErrorBar : log}
        {composer}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {costume ? <CostumeBanner costume={costume} compact={false} /> : null}
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-5 sm:p-6">
        {loadError ? loadErrorBar : log}
        {composer}
      </div>
    </div>
  );
}
