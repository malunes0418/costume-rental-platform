# Reservation Thread UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Renters and vendors can read and send reservation messages from a compact booking embed and a dedicated thread page, using the existing messages API.

**Architecture:** One `useReservationThread` hook owns load/poll/send. One `ReservationThread` component renders `compact` or `full`. Renter embed lives on `ActiveReservationCard`; vendor embed lives in the reservation dialog. Dedicated routes are `/reservations/[id]/messages` and `/vendor/reservations/[id]/messages`. No backend changes. No React Query. No inbox, unread, notifications, or websocket.

**Tech Stack:** Next.js App Router, Tailwind, existing `apiFetch` + cookie auth. Web has no test runner — do not add one. Verify with TypeScript and the browser checklist in Task 9.

**Spec:** `docs/superpowers/specs/2026-08-31-reservation-thread-ui-design.md`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `apps/web/src/lib/reservationMessages.ts` | `Message` type + list/create fetch helpers |
| `apps/web/src/lib/vendor.ts` | Re-export message helpers so existing imports keep working |
| `apps/web/src/lib/reservationChatMeta.ts` | Pure helpers: chat available, costume name, counterpart names, date range |
| `apps/web/src/lib/useReservationThread.ts` | Load, 12s visible-tab poll, optimistic send |
| `apps/web/src/components/chat/ReservationThread.tsx` | Compact and full thread UI |
| `apps/web/src/components/reservations/ActiveReservationCard.tsx` | Compact embed for renters when `status !== "CART"` |
| `apps/web/src/app/reservations/[id]/messages/page.tsx` | Renter full page |
| `apps/web/src/app/vendor/reservations/page.tsx` | Compact embed in the reservation dialog |
| `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx` | Vendor full page |

Do **not** add inbox routes, unread fields, notification calls, or WebSockets.

---

### Task 1: Message client module

**Files:**
- Create: `apps/web/src/lib/reservationMessages.ts`
- Modify: `apps/web/src/lib/vendor.ts`

- [ ] **Step 1: Create the client module**

Create `apps/web/src/lib/reservationMessages.ts`:

```ts
import { apiFetch } from "./api";

export const MESSAGE_MAX_LENGTH = 2000;

export type Message = {
  id: number;
  reservation_id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

export function listReservationMessages(id: number) {
  return apiFetch<Message[]>(`/api/reservations/${id}/messages`);
}

export function createReservationMessage(id: number, content: string) {
  return apiFetch<Message>(`/api/reservations/${id}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content })
  });
}
```

- [ ] **Step 2: Replace the copies in `vendor.ts` with re-exports**

In `apps/web/src/lib/vendor.ts`, delete the `Message` type (currently around lines 112–118) and the `listReservationMessages` / `createReservationMessage` functions (currently around lines 411–421). Add this import near the other imports at the top of the file, then re-export:

```ts
export { createReservationMessage, listReservationMessages, type Message } from "./reservationMessages";
```

Keep the export names identical so nothing else in the repo breaks.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 (or only pre-existing errors unrelated to these files).

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/lib/reservationMessages.ts apps/web/src/lib/vendor.ts
git commit -m "refactor(web): move reservation message client helpers to their own module"
```

---

### Task 2: Chat metadata helpers

**Files:**
- Create: `apps/web/src/lib/reservationChatMeta.ts`

- [ ] **Step 1: Create helpers**

Create `apps/web/src/lib/reservationChatMeta.ts`:

```ts
import { formatReservationDate } from "./reservationDisplay";
import type { ReservationStatus } from "./reservationStatus";

export function isReservationChatAvailable(status: ReservationStatus | string) {
  return status !== "CART";
}

export function reservationCostumeName(reservation: {
  id: number;
  items?: Array<{ Costume?: { name?: string | null } | null }> | null;
}) {
  return reservation.items?.[0]?.Costume?.name?.trim() || `Reservation #${reservation.id}`;
}

export function renterCounterpartName(reservation: {
  items?: Array<{
    Costume?: {
      owner?: {
        name?: string | null;
        VendorProfile?: { business_name?: string | null } | null;
      } | null;
    } | null;
  }> | null;
}) {
  const owner = reservation.items?.[0]?.Costume?.owner;
  const business = owner?.VendorProfile?.business_name?.trim();
  if (business) return business;
  const name = owner?.name?.trim();
  if (name) return name;
  return "Vendor";
}

export function vendorCounterpartName(reservation: { User?: { name?: string | null } | null }) {
  return reservation.User?.name?.trim() || "Renter";
}

export function reservationDateRangeLabel(start?: string | null, end?: string | null) {
  if (!start || !end) return "Dates pending";
  return `${formatReservationDate(start)} – ${formatReservationDate(end)}`;
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for these files.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/reservationChatMeta.ts
git commit -m "feat(web): add reservation chat metadata helpers"
```

---

### Task 3: `useReservationThread`

**Files:**
- Create: `apps/web/src/lib/useReservationThread.ts`

- [ ] **Step 1: Create the hook**

Create `apps/web/src/lib/useReservationThread.ts`:

```ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "./api";
import { useAuth } from "./auth";
import {
  MESSAGE_MAX_LENGTH,
  createReservationMessage,
  listReservationMessages,
  type Message
} from "./reservationMessages";

export const THREAD_POLL_MS = 12_000;

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function useReservationThread(reservationId: number) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const tempIdRef = useRef(-1);
  const sendingRef = useRef(false);

  const load = useCallback(
    async (mode: "initial" | "poll") => {
      if (!reservationId || reservationId <= 0) return;

      if (mode === "initial") {
        setLoading(true);
        setLoadError(null);
      }

      try {
        const next = await listReservationMessages(reservationId);
        setMessages((current) => {
          const temps = current.filter((message) => message.id < 0);
          return [...next, ...temps];
        });
        if (mode === "initial") setLoadError(null);
      } catch (error: unknown) {
        if (mode === "initial") {
          setLoadError(errorMessage(error, "Unable to load messages."));
        }
      } finally {
        if (mode === "initial") setLoading(false);
      }
    },
    [reservationId]
  );

  useEffect(() => {
    setMessages([]);
    setSendError(null);
    if (!reservationId || reservationId <= 0) return;

    void load("initial");

    const startPoll = () => {
      return window.setInterval(() => {
        if (document.visibilityState !== "visible") return;
        void load("poll");
      }, THREAD_POLL_MS);
    };

    let intervalId = startPoll();

    const onVisibility = () => {
      window.clearInterval(intervalId);
      if (document.visibilityState === "visible") {
        void load("poll");
        intervalId = startPoll();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load, reservationId]);

  const retryLoad = useCallback(() => {
    void load("initial");
  }, [load]);

  const send = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!reservationId || reservationId <= 0) return trimmed;
      if (!trimmed || trimmed.length > MESSAGE_MAX_LENGTH) return trimmed;
      if (sendingRef.current) return trimmed;
      if (!user?.id) return trimmed;

      const tempId = tempIdRef.current;
      tempIdRef.current -= 1;
      const optimistic: Message = {
        id: tempId,
        reservation_id: reservationId,
        sender_id: user.id,
        content: trimmed,
        created_at: new Date().toISOString()
      };

      sendingRef.current = true;
      setSending(true);
      setSendError(null);
      setMessages((current) => [...current, optimistic]);

      try {
        const created = await createReservationMessage(reservationId, trimmed);
        setMessages((current) => {
          const withoutTemp = current.filter((message) => message.id !== tempId);
          if (withoutTemp.some((message) => message.id === created.id)) return withoutTemp;
          return [...withoutTemp, created];
        });
        return null;
      } catch (error: unknown) {
        setMessages((current) => current.filter((message) => message.id !== tempId));
        setSendError(errorMessage(error, "Unable to send message."));
        return trimmed;
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [reservationId, user?.id]
  );

  return {
    messages,
    loading,
    loadError,
    sendError,
    sending,
    send,
    retryLoad
  };
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/useReservationThread.ts
git commit -m "feat(web): add reservation thread load, poll, and optimistic send hook"
```

---

### Task 4: `ReservationThread` component

**Files:**
- Create: `apps/web/src/components/chat/ReservationThread.tsx`

- [ ] **Step 1: Create the component**

Create `apps/web/src/components/chat/ReservationThread.tsx`:

```tsx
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

  useEffect(() => {
    const node = logRef.current;
    if (!node || !stickToBottomRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [visibleMessages.length, density]);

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
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/chat/ReservationThread.tsx
git commit -m "feat(web): add compact and full reservation thread UI"
```

---

### Task 5: Renter compact embed

**Files:**
- Modify: `apps/web/src/components/reservations/ActiveReservationCard.tsx`

- [ ] **Step 1: Import chat pieces and auth**

Add these imports to `apps/web/src/components/reservations/ActiveReservationCard.tsx`:

```tsx
import { ReservationThread } from "@/components/chat/ReservationThread";
import { useAuth } from "@/lib/auth";
import {
  isReservationChatAvailable,
  renterCounterpartName,
  reservationCostumeName
} from "@/lib/reservationChatMeta";
```

- [ ] **Step 2: Read the current user inside the component**

At the top of `ActiveReservationCard`, after the props destructure, add:

```tsx
  const { user } = useAuth();
```

- [ ] **Step 3: Render compact thread before the card closes**

Immediately before the closing `</div>` of the inner content column (the `flex min-w-0 flex-1 flex-col gap-5` div that currently ends just before the article closes — after the Payment history block), insert:

```tsx
          {user && isReservationChatAvailable(reservation.status) ? (
            <ReservationThread
              reservationId={reservation.id}
              density="compact"
              currentUserId={user.id}
              counterpartName={renterCounterpartName(reservation)}
              costumeName={reservationCostumeName(reservation)}
              fullHref={`/reservations/${reservation.id}/messages`}
              backHref="/reservations"
            />
          ) : null}
```

Do not render this for `status === "CART"`. `isReservationChatAvailable` is the only gate besides `user`.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/reservations/ActiveReservationCard.tsx
git commit -m "feat(web): embed compact reservation chat on renter booking cards"
```

---

### Task 6: Renter full page

**Files:**
- Create: `apps/web/src/app/reservations/[id]/messages/page.tsx`

- [ ] **Step 1: Create the page**

Create `apps/web/src/app/reservations/[id]/messages/page.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CalendarIcon as CalendarDays } from "@radix-ui/react-icons";

import { ReservationThread } from "@/components/chat/ReservationThread";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { myReservations, type ReservationWithItems } from "@/lib/account";
import {
  isReservationChatAvailable,
  renterCounterpartName,
  reservationCostumeName,
  reservationDateRangeLabel
} from "@/lib/reservationChatMeta";
import { getReservationStatusMeta } from "@/lib/reservationStatus";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

function Unavailable({ message }: { message: string }) {
  return (
    <div className="min-h-screen reservations-shell">
      <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-20 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-6">
          <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
            <CalendarDays className="mx-auto size-10" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">Conversation unavailable</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
          </div>
          <Link href="/reservations" className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}>
            Back to reservations
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ReservationMessagesPage() {
  const params = useParams<{ id: string }>();
  const reservationId = Number(params.id);
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [reservation, setReservation] = useState<ReservationWithItems | null | undefined>(undefined);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.replace(`/login?next=/reservations/${params.id}/messages`);
      return;
    }
    if (user.role === "ADMIN") {
      setReservation(null);
      return;
    }
    if (!Number.isFinite(reservationId) || reservationId <= 0) {
      setReservation(null);
      return;
    }

    let cancelled = false;
    myReservations()
      .then((rows) => {
        if (cancelled) return;
        const match = rows.find((row) => row.id === reservationId) ?? null;
        setReservation(match);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace(`/login?next=/reservations/${params.id}/messages`);
          return;
        }
        setReservation(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, params.id, reservationId, router, user]);

  const statusLabel = useMemo(() => {
    if (!reservation) return undefined;
    return getReservationStatusMeta(reservation.status).label;
  }, [reservation]);

  if (isAuthLoading || reservation === undefined) {
    return (
      <div className="min-h-screen reservations-shell">
        <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-10 w-64" />
          <Skeleton className="mt-8 h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!reservation || !isReservationChatAvailable(reservation.status)) {
    return <Unavailable message="This conversation isn’t available." />;
  }

  return (
    <div className="min-h-screen reservations-shell">
      <div className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-10">
        <ReservationThread
          reservationId={reservation.id}
          density="full"
          currentUserId={user.id}
          counterpartName={renterCounterpartName(reservation)}
          costumeName={reservationCostumeName(reservation)}
          statusLabel={statusLabel}
          dateRangeLabel={reservationDateRangeLabel(reservation.start_date, reservation.end_date)}
          fullHref={`/reservations/${reservation.id}/messages`}
          backHref="/reservations"
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/reservations/[id]/messages/page.tsx
git commit -m "feat(web): add renter reservation conversation page"
```

---

### Task 7: Vendor compact embed

**Files:**
- Modify: `apps/web/src/app/vendor/reservations/page.tsx`

- [ ] **Step 1: Add imports**

Add to the existing import list in `apps/web/src/app/vendor/reservations/page.tsx`:

```tsx
import { ReservationThread } from "@/components/chat/ReservationThread";
import {
  reservationCostumeName,
  reservationDateRangeLabel,
  vendorCounterpartName
} from "@/lib/reservationChatMeta";
```

`useAuth` is already imported. `Link` is not required here (the thread renders the open link).

- [ ] **Step 2: Insert compact thread in the dialog body**

Inside the `{selectedReservation && (` scrollable body, **after** the closing of the last action/status card and **before** the scrollable container closes, add:

```tsx
              {user ? (
                <ReservationThread
                  reservationId={selectedReservation.id}
                  density="compact"
                  currentUserId={user.id}
                  counterpartName={vendorCounterpartName(selectedReservation)}
                  costumeName={reservationCostumeName(selectedReservation)}
                  statusLabel={getReservationStatusMeta(selectedReservation.status).label}
                  dateRangeLabel={reservationDateRangeLabel(
                    selectedReservation.start_date,
                    selectedReservation.end_date
                  )}
                  fullHref={`/vendor/reservations/${selectedReservation.id}/messages`}
                  backHref="/vendor/reservations"
                />
              ) : null}
```

Place it as the last child of:

```tsx
<div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
```

so it sits below fulfillment actions, not inside a nested action branch. `getReservationStatusMeta` is already imported in this file.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/app/vendor/reservations/page.tsx
git commit -m "feat(web): embed compact reservation chat in the vendor booking dialog"
```

---

### Task 8: Vendor full page

**Files:**
- Create: `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx`

- [ ] **Step 1: Create the page**

Create `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ChatBubbleIcon } from "@radix-ui/react-icons";

import { ReservationThread } from "@/components/chat/ReservationThread";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import {
  reservationCostumeName,
  reservationDateRangeLabel,
  vendorCounterpartName
} from "@/lib/reservationChatMeta";
import { getReservationStatusMeta } from "@/lib/reservationStatus";
import { cn } from "@/lib/utils";
import { listVendorReservations, type Reservation } from "@/lib/vendor";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

export default function VendorReservationMessagesPage() {
  const params = useParams<{ id: string }>();
  const reservationId = Number(params.id);
  const { user, isLoading: isAuthLoading } = useAuth();
  const [reservation, setReservation] = useState<Reservation | null | undefined>(undefined);

  useEffect(() => {
    if (isAuthLoading || !user) return;
    if (!Number.isFinite(reservationId) || reservationId <= 0) {
      setReservation(null);
      return;
    }

    let cancelled = false;
    listVendorReservations()
      .then((rows) => {
        if (cancelled) return;
        setReservation(rows.find((row) => row.id === reservationId) ?? null);
      })
      .catch(() => {
        if (!cancelled) setReservation(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, reservationId, user]);

  const statusLabel = useMemo(() => {
    if (!reservation) return undefined;
    return getReservationStatusMeta(reservation.status).label;
  }, [reservation]);

  if (isAuthLoading || !user || reservation === undefined) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-12">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-10 w-64" />
        <Skeleton className="mt-8 h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-20 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-6">
          <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
            <ChatBubbleIcon className="mx-auto size-10" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">Conversation unavailable</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">This conversation isn’t available.</p>
          </div>
          <Link
            href="/vendor/reservations"
            className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}
          >
            Back to reservations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[720px] px-6 pb-24 pt-12">
      <ReservationThread
        reservationId={reservation.id}
        density="full"
        currentUserId={user.id}
        counterpartName={vendorCounterpartName(reservation)}
        costumeName={reservationCostumeName(reservation)}
        statusLabel={statusLabel}
        dateRangeLabel={reservationDateRangeLabel(reservation.start_date, reservation.end_date)}
        fullHref={`/vendor/reservations/${reservation.id}/messages`}
        backHref="/vendor/reservations"
      />
    </div>
  );
}
```

Do **not** change `sanitizeInternalNext`. Logged-out vendors keep using `vendor/layout.tsx` → `/login`.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p apps/web`

Expected: exit 0 for this file. `ChatBubbleIcon` is already used in `apps/web/src/app/admin/layout.tsx`.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/vendor/reservations/[id]/messages/page.tsx
git commit -m "feat(web): add vendor reservation conversation page"
```

---

### Task 9: Browser verification

**Files:** none (manual)

Requires `npm run dev`, MySQL, seeded users: `customer1@example.com` / `password123` and `vendor1@example.com` / `password123`.

- [ ] **Step 1: Renter compact**

Log in as the customer. Open `/reservations`. On a non-CART booking card, confirm a Messages section exists. Empty state mentions the vendor. Send a short message. The bubble appears on the right.

- [ ] **Step 2: Renter full page**

Click **Open conversation**. URL is `/reservations/{id}/messages`. The same text is there. Send another message. **Back to reservations** returns to `/reservations`.

- [ ] **Step 3: CART hidden**

A cart draft card has no Messages section. Visiting `/reservations/{cartId}/messages` shows “This conversation isn’t available.”

- [ ] **Step 4: Vendor compact + full**

Log in as the vendor. Open `/vendor/reservations`, open a booking dialog, confirm Messages at the bottom. Send a reply. Open conversation goes to `/vendor/reservations/{id}/messages` with both messages (renter left, vendor right).

- [ ] **Step 5: Logged-out renter deep link**

Log out. Visit `/reservations/{id}/messages`. Login page should include `?next=/reservations/{id}/messages`. After login as that renter, the thread loads.

- [ ] **Step 6: Not yours**

As the customer, visit `/reservations/{someoneElsesId}/messages` (or a made-up high id). Unavailable. As the vendor, visit a reservation id you do not own. Unavailable.

- [ ] **Step 7: Terminal status still sends**

On a COMPLETED or CANCELLED booking (if seed data has one; otherwise complete a flow), composer still sends for both roles.

- [ ] **Step 8: No follow-up work**

Confirm you did **not** add inbox nav, unread badges, notification creates, or sockets.

---

## Spec coverage (self-review)

| Spec item | Task |
|-----------|------|
| Hybrid compact + full, shared component | 4, 5, 6, 7, 8 |
| Compact last 3 + composer + Open conversation | 4 |
| Routes `/reservations/[id]/messages` and `/vendor/reservations/[id]/messages` | 6, 8 |
| `status !== "CART"` | 2, 5, 6 |
| Composer enabled after completed/cancelled/rejected | 4 (no disable-by-status) |
| `useReservationThread` + densities, no React Query | 3, 4 |
| Existing GET/POST messages API | 1 |
| Helpers moved out of `vendor.ts` | 1 |
| 12s poll, pause when hidden | 3 |
| Optimistic send, trim, 2000 cap | 3, 4 |
| Identity by `sender_id` | 4 |
| Counterpart names | 2, 5–8 |
| Load/send/poll errors | 3, 4 |
| Renter login `?next=` | 6 |
| No vendor `next` change | 8 |
| Browser checks | 9 |
| No inbox/unread/notifications/realtime | File structure + Task 9 step 8 |
