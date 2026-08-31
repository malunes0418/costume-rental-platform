"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MESSAGE_MAX_LENGTH } from "@/lib/reservationMessages";
import { useReservationThread } from "@/lib/useReservationThread";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export type ReservationThreadProps = {
  reservationId: number;
  density: "compact" | "full";
  currentUserId: number;
  counterpartName: string;
  costumeName: string;
  statusLabel?: string;
  dateRangeLabel?: string;
  fullHref: string;
  backHref: string;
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

export function ReservationThread({
  reservationId,
  density,
  currentUserId,
  counterpartName,
  costumeName,
  statusLabel,
  dateRangeLabel,
  fullHref,
  backHref
}: ReservationThreadProps) {
  const { messages, loading, loadError, sendError, sending, send, retryLoad } = useReservationThread(reservationId);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  const visibleMessages = useMemo(() => {
    if (density === "compact") return messages.slice(-3);
    return messages;
  }, [density, messages]);

  const lastMessageId = messages[messages.length - 1]?.id;

  useEffect(() => {
    const node = logRef.current;
    if (!node || !stickToBottomRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [lastMessageId, density]);

  async function handleSend() {
    const failed = await send(draft);
    if (failed === null) {
      setDraft("");
      stickToBottomRef.current = true;
      return;
    }
    setDraft(failed);
    toast.error("Unable to send message.");
  }

  const canSend = draft.trim().length > 0 && draft.trim().length <= MESSAGE_MAX_LENGTH && !sending;
  const composerDisabled = sending || loading;

  const emptyCopy =
    density === "compact"
      ? `Message ${counterpartName} about this booking.`
      : `No messages yet. Say hello to ${counterpartName}.`;

  const composer = (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) return;
        void handleSend();
      }}
    >
      {density === "compact" ? (
        <Input
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="Write a message…"
          disabled={composerDisabled}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Message"
        />
      ) : (
        <textarea
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder="Write a message…"
          disabled={composerDisabled}
          rows={3}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Message"
          className="min-h-20 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50"
        />
      )}
      {sendError ? <p className="text-xs text-destructive">{sendError}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {draft.trim().length}/{MESSAGE_MAX_LENGTH}
        </p>
        <Button type="submit" size="sm" className={actionLabelClass} disabled={!canSend}>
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
      className={cn(
        "space-y-2 overflow-y-auto",
        density === "compact" ? "max-h-40" : "min-h-64 flex-1"
      )}
    >
      {loading && messages.length === 0 ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-3/4 rounded-xl" />
          <Skeleton className="ml-auto h-10 w-2/3 rounded-xl" />
        </div>
      ) : null}

      {!loading && messages.length === 0 && !loadError ? (
        <p className="text-sm text-muted-foreground">{emptyCopy}</p>
      ) : null}

      {visibleMessages.map((message) => {
        const mine = message.sender_id === currentUserId;
        return (
          <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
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
    </div>
  );

  if (density === "compact") {
    return (
      <section className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Messages</p>
          <Link
            href={fullHref}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), actionLabelClass)}
          >
            Open conversation
          </Link>
        </div>
        {loadError ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-destructive">{loadError}</p>
            <Button type="button" variant="outline" size="sm" className={actionLabelClass} onClick={retryLoad}>
              Retry
            </Button>
          </div>
        ) : (
          log
        )}
        {composer}
      </section>
    );
  }

  const subtitle = [counterpartName, dateRangeLabel, statusLabel].filter(Boolean).join(" · ");

  return (
    <div className="flex min-h-[70vh] flex-col gap-5">
      <div className="space-y-2">
        <Link href={backHref} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), actionLabelClass, "-ml-2 w-fit")}>
          Back to reservations
        </Link>
        <h1 className="font-display text-3xl font-semibold text-foreground md:text-4xl">{costumeName}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="panel-card flex min-h-0 flex-1 flex-col gap-4 p-5 sm:p-6">
        {loadError ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button type="button" variant="outline" size="sm" className={actionLabelClass} onClick={retryLoad}>
              Retry
            </Button>
          </div>
        ) : (
          log
        )}
        {composer}
      </div>
    </div>
  );
}
