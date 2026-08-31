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
  const generationRef = useRef(0);
  const reservationIdRef = useRef(reservationId);
  reservationIdRef.current = reservationId;

  const load = useCallback(
    async (mode: "initial" | "poll") => {
      if (!reservationId || reservationId <= 0) return;
      const generation = generationRef.current;

      if (mode === "initial") {
        setLoading(true);
        setLoadError(null);
      }

      try {
        const next = await listReservationMessages(reservationId);
        if (generation !== generationRef.current) return;
        setMessages((current) => {
          const serverIds = new Set(next.map((message) => message.id));
          const locals = current.filter(
            (message) => message.id < 0 || !serverIds.has(message.id)
          );
          return [...next, ...locals];
        });
        setLoadError(null);
      } catch (error: unknown) {
        if (generation !== generationRef.current) return;
        if (mode === "initial") {
          setLoadError(errorMessage(error, "Unable to load messages."));
        }
      } finally {
        if (generation !== generationRef.current) return;
        if (mode === "initial") setLoading(false);
      }
    },
    [reservationId]
  );

  useEffect(() => {
    setMessages([]);
    setSendError(null);
    setLoadError(null);
    setSending(false);
    sendingRef.current = false;
    if (!reservationId || reservationId <= 0) {
      setLoading(false);
      return () => {
        generationRef.current += 1;
      };
    }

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
      generationRef.current += 1;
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

      const sentReservationId = reservationId;
      const generation = generationRef.current;

      try {
        const created = await createReservationMessage(sentReservationId, trimmed);
        if (
          reservationIdRef.current !== sentReservationId ||
          generation !== generationRef.current
        ) {
          return null;
        }
        setMessages((current) => {
          const withoutTemp = current.filter((message) => message.id !== tempId);
          if (withoutTemp.some((message) => message.id === created.id)) return withoutTemp;
          return [...withoutTemp, created];
        });
        return null;
      } catch (error: unknown) {
        if (
          reservationIdRef.current !== sentReservationId ||
          generation !== generationRef.current
        ) {
          return trimmed;
        }
        setMessages((current) => current.filter((message) => message.id !== tempId));
        setSendError(errorMessage(error, "Unable to send message."));
        return trimmed;
      } finally {
        if (
          reservationIdRef.current === sentReservationId &&
          generation === generationRef.current
        ) {
          sendingRef.current = false;
          setSending(false);
        }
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
