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

import { useAuth, type AuthUser } from "./auth";
import {
  listConversations,
  openConversation,
  type InboxRow,
  type OpenConversationRequest
} from "./conversations";
import { THREAD_POLL_MS } from "./useConversationThread";

const MAX_EXPANDED = 3;

export type DockItem = {
  conversationId: number;
  counterpartName: string;
  expanded: boolean;
  costumeId: number | null;
  reservationId: number | null;
};

type MessengerContextValue = {
  dock: DockItem[];
  openThread: (body: OpenConversationRequest, counterpartName: string) => Promise<void>;
  closeThread: (conversationId: number) => void;
  minimizeThread: (conversationId: number) => void;
  expandThread: (conversationId: number) => void;
  clearThreadTag: (conversationId: number) => void;
  inbox: InboxRow[];
  refreshInbox: () => Promise<void>;
  totalUnread: number;
};

const MessengerContext = createContext<MessengerContextValue | null>(null);

function isMessengerEligible(user: AuthUser | null): user is AuthUser {
  return Boolean(user && user.role !== "ADMIN");
}

function resolveTag(
  returned: number | null,
  fromBody: number | undefined
): number | null {
  if (typeof returned === "number" && returned > 0) return returned;
  if (typeof fromBody === "number" && fromBody > 0) return fromBody;
  return returned ?? fromBody ?? null;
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

export function MessengerProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const [dock, setDock] = useState<DockItem[]>([]);
  const [inbox, setInbox] = useState<InboxRow[]>([]);
  const eligibleUserIdRef = useRef<number | null>(null);
  eligibleUserIdRef.current = isMessengerEligible(user) ? user.id : null;

  const refreshInbox = useCallback(async () => {
    const uid = eligibleUserIdRef.current;
    if (!uid) return;
    try {
      const rows = await listConversations();
      if (eligibleUserIdRef.current !== uid) return;
      setInbox(rows);
    } catch {
      // Keep the last snapshot until the next successful poll.
    }
  }, []);

  useEffect(() => {
    if (isLoading) return;
    setDock([]);
    setInbox([]);
    if (!isMessengerEligible(user)) return;
    void refreshInbox();
  }, [isLoading, user?.id, user?.role, refreshInbox]);

  useEffect(() => {
    if (isLoading) return;
    if (!isMessengerEligible(user)) return;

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
  }, [isLoading, user?.id, user?.role, refreshInbox]);

  const openThread = useCallback(
    async (body: OpenConversationRequest, counterpartName: string) => {
      if (!eligibleUserIdRef.current) return;
      const opened = await openConversation(body);
      if (!eligibleUserIdRef.current) return;

      const conversationId = opened.conversation.id;
      const costumeId = resolveTag(
        opened.costume_id,
        "costume_id" in body ? body.costume_id : undefined
      );
      const reservationId = resolveTag(
        opened.reservation_id,
        "reservation_id" in body ? body.reservation_id : undefined
      );

      setDock((current) => {
        const existing = current.some((item) => item.conversationId === conversationId);
        const next = existing
          ? current.map((item) =>
              item.conversationId === conversationId
                ? {
                    ...item,
                    counterpartName,
                    expanded: true,
                    costumeId,
                    reservationId
                  }
                : item
            )
          : [
              ...current,
              {
                conversationId,
                counterpartName,
                expanded: true,
                costumeId,
                reservationId
              }
            ];
        return collapseOldestExpanded(next, conversationId);
      });
    },
    []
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

  const expandThread = useCallback((conversationId: number) => {
    if (!eligibleUserIdRef.current) return;
    setDock((current) => {
      if (!current.some((item) => item.conversationId === conversationId)) return current;
      const next = current.map((item) =>
        item.conversationId === conversationId ? { ...item, expanded: true } : item
      );
      return collapseOldestExpanded(next, conversationId);
    });
  }, []);

  const clearThreadTag = useCallback((conversationId: number) => {
    if (!eligibleUserIdRef.current) return;
    setDock((current) =>
      current.map((item) =>
        item.conversationId === conversationId
          ? { ...item, costumeId: null, reservationId: null }
          : item
      )
    );
  }, []);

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
      clearThreadTag,
      inbox,
      refreshInbox,
      totalUnread
    }),
    [
      dock,
      openThread,
      closeThread,
      minimizeThread,
      expandThread,
      clearThreadTag,
      inbox,
      refreshInbox,
      totalUnread
    ]
  );

  return <MessengerContext.Provider value={value}>{children}</MessengerContext.Provider>;
}

export function useMessenger() {
  const ctx = useContext(MessengerContext);
  if (!ctx) throw new Error("useMessenger must be used within MessengerProvider");
  return ctx;
}
