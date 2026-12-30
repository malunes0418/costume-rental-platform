"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { TypingDots } from "@/components/chat/TypingDots";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MESSAGE_MAX_LENGTH, type ConversationCounterpart } from "@/lib/conversations";
import { useTypingEmitter } from "@/lib/MessengerContext";
import { useConversationThread } from "@/lib/useConversationThread";
import { cn } from "@/lib/utils";
import { snapTime } from "@/lib/wearDate";

export type ConversationThreadProps = {
  conversationId: number;
  currentUserId: number;
  counterpartName: string;
  density: "dock" | "inbox";
  counterpart?: ConversationCounterpart | null;
  costumeId?: number | null;
  reservationId?: number | null;
  pausePoll?: boolean;
  placeholder?: string;
};

/** Messages sent within ten minutes of each other share one time. */
const PAUSE_MS = 10 * 60 * 1000;

/** Half-written messages, kept while a chat is minimized or another one is open. */
const drafts = new Map<string, string>();

export function ConversationThread({
  conversationId,
  currentUserId,
  counterpartName,
  density,
  counterpart,
  costumeId,
  reservationId,
  pausePoll,
  placeholder = "Write a message"
}: ConversationThreadProps) {
  const { messages, loading, loadError, sendError, sending, send, retryLoad, counterpartTyping } =
    useConversationThread(conversationId, { pausePoll: pausePoll ?? false });
  const { onDraftChange, onBlur } = useTypingEmitter(conversationId);
  const draftKey = `${currentUserId}:${conversationId}`;
  const [draft, setDraftText] = useState(() => drafts.get(draftKey) ?? "");
  const logRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  const lastMessageId = messages[messages.length - 1]?.id;
  const typingName = counterpart?.name?.trim() || counterpartName;

  useEffect(() => {
    const node = logRef.current;
    if (!node || !stickToBottomRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [lastMessageId, density, counterpartTyping]);

  function setDraft(text: string) {
    setDraftText(text);
    if (text) drafts.set(draftKey, text);
    else drafts.delete(draftKey);
  }

  async function handleSend() {
    const failed = await send(draft, {
      costume_id: costumeId ?? undefined,
      reservation_id: reservationId ?? undefined
    });
    if (failed === null) {
      // Anything typed while it was sending stays.
      const typed = drafts.get(draftKey) ?? "";
      setDraft(typed.startsWith(draft) ? typed.slice(draft.length).trimStart() : typed);
      onDraftChange("");
      stickToBottomRef.current = true;
      return;
    }
    toast.error("That didn't send. Try again.");
  }

  const canSend = draft.trim().length > 0 && draft.trim().length <= MESSAGE_MAX_LENGTH && !sending;

  const nearLimit = draft.length > MESSAGE_MAX_LENGTH - 200;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {loadError ? (
        <div role="alert" className="flex flex-1 flex-wrap content-start items-center gap-3 font-semibold">
          {loadError}
          <Button type="button" variant="secondary" onClick={retryLoad}>
            Try again
          </Button>
        </div>
      ) : (
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          // Reading back up the chat needs the arrow keys to reach it.
          tabIndex={0}
          onScroll={(event) => {
            const node = event.currentTarget;
            stickToBottomRef.current = node.scrollTop + node.clientHeight >= node.scrollHeight - 80;
          }}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="mt-auto grid gap-2 py-1">
            {loading && messages.length === 0 ? (
              <>
                <Skeleton className="h-12 w-3/5 rounded-[22px]" />
                <Skeleton className="ml-auto h-12 w-2/5 rounded-[22px]" />
              </>
            ) : null}
            {!loading && messages.length === 0 ? (
              <p className="m-0 py-3 text-muted-foreground">Say hi to {counterpartName}.</p>
            ) : null}
            {messages.map((message, index) => {
              const mine = Number(message.sender_id) === Number(currentUserId);
              const previous = messages[index - 1];
              const pause =
                !previous || Date.parse(message.created_at) - Date.parse(previous.created_at) > PAUSE_MS;
              return (
                <div key={message.id} className={cn("grid", mine && "justify-items-end")}>
                  {pause ? (
                    <span className="justify-self-center py-1.5 text-sm text-muted-foreground">
                      {snapTime(message.created_at)}
                    </span>
                  ) : null}
                  <p
                    className={cn(
                      "m-0 w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-[22px] px-[18px] py-3 leading-snug",
                      mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-tile"
                    )}
                  >
                    {message.content}
                  </p>
                </div>
              );
            })}
            {counterpartTyping ? <TypingDots name={typingName} /> : null}
          </div>
        </div>
      )}
      <form
        className="grid gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) void handleSend();
        }}
      >
        {sendError ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {sendError}
          </p>
        ) : null}
        <div className="flex items-end gap-2.5">
          <textarea
            value={draft}
            rows={1}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder={placeholder}
            disabled={loading}
            aria-label="Message"
            data-testid="messenger-composer"
            onChange={(event) => {
              setDraft(event.target.value);
              onDraftChange(event.target.value);
            }}
            onKeyDown={(event) => {
              // Enter sends, Shift and Enter starts a new line.
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (canSend) void handleSend();
            }}
            onBlur={onBlur}
            className={cn(
              fieldClass,
              "field-sizing-content max-h-40 flex-1 resize-none rounded-[28px] px-5 py-[15px] leading-[26px]",
              density === "dock" ? "min-h-[50px] py-3" : "min-h-14"
            )}
          />
          <Button
            type="submit"
            size={density === "dock" ? "default" : "lg"}
            className={density === "dock" ? "px-5" : "min-h-14 px-7"}
            disabled={!canSend}
            data-testid="messenger-send"
          >
            Send
          </Button>
        </div>
        {nearLimit ? (
          <p className="m-0 text-sm text-muted-foreground">{MESSAGE_MAX_LENGTH - draft.length} characters left</p>
        ) : null}
      </form>
    </div>
  );
}
