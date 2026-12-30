"use client";

import { useCallback, useEffect, useState } from "react";

import { markAllNotificationsRead, markNotificationRead, myNotifications, type Notification } from "./account";
import { ApiError } from "./api";
import { useAuth } from "./auth";

type State = { userId: number; items: Notification[]; error: string | null };

export function useNotifications() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<State | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    myNotifications()
      .then((items) => {
        if (!cancelled) setState({ userId, items, error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({ userId, items: [], error: error instanceof ApiError ? error.message : "Check your connection." });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  const current = state && state.userId === userId ? state : null;
  const items = current?.items ?? [];

  const patch = useCallback((change: (item: Notification) => Notification) => {
    setState((prev) => (prev ? { ...prev, items: prev.items.map(change) } : prev));
  }, []);

  const markRead = useCallback(
    async (notification: Notification) => {
      if (notification.is_read) return;
      patch((item) => (item.id === notification.id ? { ...item, is_read: true } : item));
      try {
        await markNotificationRead(notification.id);
      } catch {
        patch((item) => (item.id === notification.id ? { ...item, is_read: false } : item));
      }
    },
    [patch]
  );

  const markAllRead = useCallback(async () => {
    await markAllNotificationsRead();
    patch((item) => ({ ...item, is_read: true }));
  }, [patch]);

  return {
    items,
    unread: items.filter((item) => !item.is_read).length,
    isLoading: Boolean(userId) && !current,
    error: current?.error ?? null,
    markRead,
    markAllRead,
    reload: () => setReloadKey((key) => key + 1)
  };
}
