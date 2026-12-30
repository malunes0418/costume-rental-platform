"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";

import { useAuth, type AuthUser } from "./auth";
import {
  conversationEvents,
  counterpartDisplayName,
  getConversation,
  listConversations,
  markConversationRead,
  openConversation,
  type ConversationCostumeSummary,
  type ConversationCounterpart,
  type ConversationOpened,
  type InboxRow,
  type OpenConversationRequest,
  type PresencePayload,
  type TypingPayload
} from "./conversations";
import { THREAD_POLL_MS } from "./useConversationThread";

const MAX_EXPANDED = 3;
const TYPING_START_THROTTLE_MS = 2000;
const DESKTOP_MESSENGER_MQ = "(min-width: 1024px)";

export type DockItem = {
  conversationId: number;
  counterpartName: string;
  expanded: boolean;
  counterpart?: ConversationCounterpart;
  costume: ConversationCostumeSummary | null;
  reservationId: number | null;
};

export type InboxState = "loading" | "ready" | "failed";

type MessengerContextValue = {
  dock: DockItem[];
  openThread: (body: OpenConversationRequest, counterpartName: string) => Promise<void>;
  closeThread: (conversationId: number) => void;
  minimizeThread: (conversationId: number) => void;
  expandThread: (conversationId: number) => void;
  selectInboxConversation: (conversationId: number) => Promise<void>;
  emitTyping: (conversationId: number, typing: boolean) => void;
  inbox: InboxRow[];
  /** "failed" only while no inbox has ever loaded, so an empty list is never taken for "no messages". */
  inboxState: InboxState;
  refreshInbox: () => Promise<void>;
  /** For "Try again": shows it is loading. */
  retryInbox: () => void;
  totalUnread: number;
  socketConnected: boolean;
};

const MessengerContext = createContext<MessengerContextValue | null>(null);

function isMessengerEligible(user: AuthUser | null): user is AuthUser {
  return Boolean(user && user.role !== "ADMIN");
}

function isVendorConsolePath(pathname: string): boolean {
  return pathname === "/vendor" || pathname.startsWith("/vendor/");
}

function inboxBasePath(pathname: string): "/messages" | "/vendor/messages" {
  return isVendorConsolePath(pathname) ? "/vendor/messages" : "/messages";
}

function isDesktopMessengerViewport() {
  return window.matchMedia(DESKTOP_MESSENGER_MQ).matches;
}

function asPositiveInt(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function normalizeLastActiveAt(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : value;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  return null;
}

function parseTypingPayload(payload: unknown): TypingPayload | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as { conversation_id?: unknown; user_id?: unknown; typing?: unknown };
  const conversation_id = asPositiveInt(raw.conversation_id);
  const user_id = asPositiveInt(raw.user_id);
  if (conversation_id == null || user_id == null) return null;
  if (typeof raw.typing !== "boolean") return null;
  return { conversation_id, user_id, typing: raw.typing };
}

function parsePresencePayload(payload: unknown): PresencePayload | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as { user_id?: unknown; is_online?: unknown; last_active_at?: unknown };
  const user_id = asPositiveInt(raw.user_id);
  if (user_id == null) return null;
  if (typeof raw.is_online !== "boolean") return null;
  return {
    user_id,
    is_online: raw.is_online,
    last_active_at: normalizeLastActiveAt(raw.last_active_at)
  };
}

function mergePresenceIntoCounterpart(
  counterpart: ConversationCounterpart | undefined,
  presenceByUser: Map<number, PresencePayload>
): ConversationCounterpart | undefined {
  if (!counterpart) return counterpart;
  const presence = presenceByUser.get(Number(counterpart.id));
  if (!presence) return counterpart;
  return applyPresenceToCounterpart(counterpart, presence);
}

function mergePresenceIntoInbox(
  rows: InboxRow[],
  presenceByUser: Map<number, PresencePayload>
): InboxRow[] {
  if (presenceByUser.size === 0) return rows;
  return rows.map((row) => {
    const counterpart = mergePresenceIntoCounterpart(row.counterpart, presenceByUser);
    return counterpart && counterpart !== row.counterpart ? { ...row, counterpart } : row;
  });
}

function dockNameFromOpened(opened: ConversationOpened, fallback: string): string {
  return counterpartDisplayName(opened.counterpart, fallback.trim() || "Conversation");
}

function upsertExpandedDockItem(
  items: DockItem[],
  next: Omit<DockItem, "expanded"> & { expanded?: boolean }
): DockItem[] {
  const conversationId = next.conversationId;
  const existing = items.some((item) => item.conversationId === conversationId);
  const mapped = existing
    ? items.map((item) =>
        item.conversationId === conversationId
          ? {
              ...item,
              ...next,
              expanded: true
            }
          : item
      )
    : [...items, { ...next, expanded: true }];
  return collapseOldestExpanded(mapped, conversationId);
}

function collapseOldestExpanded(items: DockItem[], keepId: number): DockItem[] {
  const expandedCount = items.filter((item) => item.expanded).length;
  if (expandedCount <= MAX_EXPANDED) return items;
  const oldest = items.find((item) => item.expanded && item.conversationId !== keepId);
  if (!oldest) return items;
  return items.map((item) =>
    item.conversationId === oldest.conversationId ? { ...item, expanded: false } : item
  );
}

function applyPresenceToCounterpart(
  counterpart: ConversationCounterpart | undefined,
  presence: PresencePayload
): ConversationCounterpart | undefined {
  if (!counterpart || Number(counterpart.id) !== Number(presence.user_id)) return counterpart;
  return {
    ...counterpart,
    is_online: presence.is_online,
    last_active_at: presence.last_active_at
  };
}

export function MessengerProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [dock, setDock] = useState<DockItem[]>([]);
  const [inbox, setInbox] = useState<InboxRow[]>([]);
  const [inboxState, setInboxState] = useState<InboxState>("loading");
  const [socketConnected, setSocketConnected] = useState(false);
  const eligibleUserIdRef = useRef<number | null>(null);
  eligibleUserIdRef.current = isMessengerEligible(user) ? user.id : null;
  const socketRef = useRef<Socket | null>(null);
  const typingStartAtRef = useRef<Map<number, number>>(new Map());
  const presenceByUserRef = useRef<Map<number, PresencePayload>>(new Map());
  const inboxRef = useRef<InboxRow[]>([]);
  inboxRef.current = inbox;
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const refreshInbox = useCallback(async () => {
    const uid = eligibleUserIdRef.current;
    if (!uid) return;
    try {
      const rows = await listConversations();
      if (eligibleUserIdRef.current !== uid) return;
      setInbox(
        socketRef.current?.connected
          ? mergePresenceIntoInbox(rows, presenceByUserRef.current)
          : rows
      );
      setInboxState("ready");
    } catch {
      if (eligibleUserIdRef.current !== uid) return;
      // Keep the last snapshot until the next successful poll.
      setInboxState((current) => (current === "ready" ? current : "failed"));
    }
  }, []);

  const retryInbox = useCallback(() => {
    setInboxState((current) => (current === "failed" ? "loading" : current));
    void refreshInbox();
  }, [refreshInbox]);

  const markReadAndRefresh = useCallback(
    async (conversationId: number) => {
      try {
        await markConversationRead(conversationId);
        await refreshInbox();
      } catch {
        // Keep the last snapshot if read/inbox refresh fails.
      }
    },
    [refreshInbox]
  );

  useEffect(() => {
    if (isLoading) return;
    setDock([]);
    setInbox([]);
    setInboxState("loading");
    presenceByUserRef.current.clear();
    if (!isMessengerEligible(user)) return;
    void refreshInbox();
  }, [isLoading, user?.id, user?.role, refreshInbox]);

  useEffect(() => {
    if (isLoading) return;
    if (!isMessengerEligible(user)) {
      setSocketConnected(false);
      return;
    }

    const socket: Socket = io(process.env.NEXT_PUBLIC_API_URL, { withCredentials: true });
    socketRef.current = socket;

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => {
      presenceByUserRef.current.clear();
      setSocketConnected(false);
    };
    const onMessageNew = (payload: unknown) => {
      conversationEvents.dispatchEvent(new CustomEvent("message", { detail: payload }));
      void refreshInbox();
    };
    const onUnread = () => {
      void refreshInbox();
    };
    const onTyping = (payload: unknown) => {
      const detail = parseTypingPayload(payload);
      if (!detail) return;
      conversationEvents.dispatchEvent(new CustomEvent("typing", { detail }));
    };
    const onPresence = (payload: unknown) => {
      const presence = parsePresencePayload(payload);
      if (!presence) return;
      presenceByUserRef.current.set(presence.user_id, presence);
      conversationEvents.dispatchEvent(new CustomEvent("presence", { detail: presence }));

      setInbox((rows) =>
        rows.map((row) => {
          const counterpart = applyPresenceToCounterpart(row.counterpart, presence);
          return counterpart && counterpart !== row.counterpart ? { ...row, counterpart } : row;
        })
      );
      setDock((items) =>
        items.map((item) => {
          const counterpart = applyPresenceToCounterpart(item.counterpart, presence);
          return counterpart !== item.counterpart ? { ...item, counterpart } : item;
        })
      );
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("message:new", onMessageNew);
    socket.on("unread", onUnread);
    socket.on("typing", onTyping);
    socket.on("presence", onPresence);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("message:new", onMessageNew);
      socket.off("unread", onUnread);
      socket.off("typing", onTyping);
      socket.off("presence", onPresence);
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
      typingStartAtRef.current.clear();
      presenceByUserRef.current.clear();
      setSocketConnected(false);
    };
  }, [isLoading, user?.id, user?.role, refreshInbox]);

  useEffect(() => {
    if (isLoading) return;
    if (!isMessengerEligible(user)) return;
    if (socketConnected) return;

    const startPoll = () => {
      return window.setInterval(() => {
        if (document.visibilityState !== "visible") return;
        void refreshInbox();
      }, THREAD_POLL_MS);
    };

    let intervalId = startPoll();

    const onVisibility = () => {
      window.clearInterval(intervalId);
      if (document.visibilityState === "visible") {
        void refreshInbox();
        intervalId = startPoll();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isLoading, user?.id, user?.role, refreshInbox, socketConnected]);

  const emitTyping = useCallback((conversationId: number, typing: boolean) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    const id = asPositiveInt(conversationId);
    if (id == null) return;

    if (typing) {
      const last = typingStartAtRef.current.get(id) ?? 0;
      const now = Date.now();
      if (now - last < TYPING_START_THROTTLE_MS) return;
      typingStartAtRef.current.set(id, now);
      socket.emit("typing:start", { conversation_id: id });
      return;
    }

    typingStartAtRef.current.delete(id);
    socket.emit("typing:stop", { conversation_id: id });
  }, []);

  const openThread = useCallback(
    async (body: OpenConversationRequest, counterpartName: string) => {
      if (!eligibleUserIdRef.current) return;
      const opened = await openConversation(body);
      if (!eligibleUserIdRef.current) return;

      const conversationId = asPositiveInt(opened.conversation.id);
      if (conversationId == null) return;
      const reservationId = asPositiveInt(opened.reservation_id);
      const counterpart = socketRef.current?.connected
        ? mergePresenceIntoCounterpart(opened.counterpart, presenceByUserRef.current) ??
          opened.counterpart
        : opened.counterpart;

      if (!isDesktopMessengerViewport()) {
        router.push(`${inboxBasePath(pathnameRef.current)}?c=${conversationId}`);
        void markReadAndRefresh(conversationId);
        return;
      }

      setDock((current) =>
        upsertExpandedDockItem(current, {
          conversationId,
          counterpartName: dockNameFromOpened(opened, counterpartName),
          counterpart,
          costume: opened.costume ?? null,
          reservationId
        })
      );

      void markReadAndRefresh(conversationId);
    },
    [markReadAndRefresh, router]
  );

  const closeThread = useCallback((conversationId: number) => {
    if (!eligibleUserIdRef.current) return;
    setDock((current) => current.filter((item) => item.conversationId !== conversationId));
  }, []);

  const minimizeThread = useCallback((conversationId: number) => {
    if (!eligibleUserIdRef.current) return;
    setDock((current) =>
      current.map((item) =>
        item.conversationId === conversationId ? { ...item, expanded: false } : item
      )
    );
  }, []);

  const expandThread = useCallback(
    (conversationId: number) => {
      if (!eligibleUserIdRef.current) return;
      setDock((current) => {
        if (!current.some((item) => item.conversationId === conversationId)) return current;
        const next = current.map((item) =>
          item.conversationId === conversationId ? { ...item, expanded: true } : item
        );
        return collapseOldestExpanded(next, conversationId);
      });
      void markReadAndRefresh(conversationId);
    },
    [markReadAndRefresh]
  );

  const selectInboxConversation = useCallback(
    async (conversationId: number) => {
      if (!eligibleUserIdRef.current) return;
      const id = asPositiveInt(conversationId);
      if (id == null) return;

      if (!isDesktopMessengerViewport()) {
        router.push(`${inboxBasePath(pathnameRef.current)}?c=${id}`);
        return;
      }

      const row = inboxRef.current.find((item) => Number(item.id) === id);
      const overlayPresence = Boolean(socketRef.current?.connected);
      let counterpart: ConversationCounterpart | undefined = overlayPresence
        ? mergePresenceIntoCounterpart(row?.counterpart, presenceByUserRef.current)
        : row?.counterpart;
      let costume: ConversationCostumeSummary | null = row?.costume ?? null;
      let counterpartName = counterpartDisplayName(counterpart ?? row?.counterpart, "Conversation");

      if (!row) {
        try {
          const header = await getConversation(id);
          if (!eligibleUserIdRef.current) return;
          counterpart =
            overlayPresence && socketRef.current?.connected
              ? mergePresenceIntoCounterpart(header.counterpart, presenceByUserRef.current) ??
                header.counterpart
              : header.counterpart;
          costume = header.costume ?? null;
          counterpartName = counterpartDisplayName(counterpart, "Conversation");
        } catch {
          toast.error("The chat didn't open. Try again.");
          return;
        }
      }

      setDock((current) =>
        upsertExpandedDockItem(current, {
          conversationId: id,
          counterpartName,
          counterpart,
          costume,
          reservationId: current.find((item) => item.conversationId === id)?.reservationId ?? null
        })
      );

      void markReadAndRefresh(id);
    },
    [markReadAndRefresh, router]
  );

  const totalUnread = useMemo(
    () => inbox.reduce((sum, row) => sum + (row.unread_count || 0), 0),
    [inbox]
  );

  const value = useMemo<MessengerContextValue>(
    () => ({
      dock,
      openThread,
      closeThread,
      minimizeThread,
      expandThread,
      selectInboxConversation,
      emitTyping,
      inbox,
      inboxState,
      refreshInbox,
      retryInbox,
      totalUnread,
      socketConnected
    }),
    [
      dock,
      openThread,
      closeThread,
      minimizeThread,
      expandThread,
      selectInboxConversation,
      emitTyping,
      inbox,
      inboxState,
      refreshInbox,
      retryInbox,
      totalUnread,
      socketConnected
    ]
  );

  return <MessengerContext.Provider value={value}>{children}</MessengerContext.Provider>;
}

export function useMessenger() {
  const ctx = useContext(MessengerContext);
  if (!ctx) throw new Error("useMessenger must be used within MessengerProvider");
  return ctx;
}

export function useTypingEmitter(conversationId: number) {
  const { emitTyping } = useMessenger();

  const stop = useCallback(() => {
    const id = asPositiveInt(conversationId);
    if (id == null) return;
    emitTyping(id, false);
  }, [conversationId, emitTyping]);

  const onDraftChange = useCallback(
    (value: string) => {
      const id = asPositiveInt(conversationId);
      if (id == null) return;
      if (!value.trim()) {
        emitTyping(id, false);
        return;
      }
      emitTyping(id, true);
    },
    [conversationId, emitTyping]
  );

  useEffect(() => {
    return () => {
      const id = asPositiveInt(conversationId);
      if (id == null) return;
      emitTyping(id, false);
    };
  }, [conversationId, emitTyping]);

  return { onDraftChange, onBlur: stop, stop };
}
