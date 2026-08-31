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
