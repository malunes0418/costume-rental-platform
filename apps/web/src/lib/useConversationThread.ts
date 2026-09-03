"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "./api";
import { useAuth } from "./auth";
import {
  MESSAGE_MAX_LENGTH,
  conversationEvents,
  createConversationMessage,
  listConversationMessages,
  type ConversationMessage,
  type TypingPayload
} from "./conversations";

export const THREAD_POLL_MS = 12_000;
export const TYPING_IDLE_MS = 6_000;

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function useConversationThread(
  conversationId: number,
  options?: { pausePoll?: boolean }
) {
  const pausePoll = options?.pausePoll ?? false;
  const { user } = useAuth();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [counterpartTyping, setCounterpartTyping] = useState(false);
  const tempIdRef = useRef(-1);
  const sendingRef = useRef(false);
  const generationRef = useRef(0);
  const conversationIdRef = useRef(conversationId);
  conversationIdRef.current = conversationId;

  const load = useCallback(
    async (mode: "initial" | "poll") => {
      if (!conversationId || conversationId <= 0) return;
      const generation = generationRef.current;

      if (mode === "initial") {
        setLoading(true);
        setLoadError(null);
      }

      try {
        const next = await listConversationMessages(conversationId);
        if (generation !== generationRef.current) return;
        setMessages((current) => {
          const serverIds = new Set(next.map((message) => Number(message.id)));
          const locals = current.filter((message) => {
            const id = Number(message.id);
            return id < 0 || !serverIds.has(id);
          });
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
    [conversationId]
  );

  useEffect(() => {
    setMessages([]);
    setSendError(null);
    setLoadError(null);
    setSending(false);
    sendingRef.current = false;
    if (!conversationId || conversationId <= 0) {
      setLoading(false);
      return () => {
        generationRef.current += 1;
      };
    }

    void load("initial");

    return () => {
      generationRef.current += 1;
    };
  }, [load, conversationId]);

  useEffect(() => {
    if (!conversationId || conversationId <= 0) return;

    const onMessage = (event: Event) => {
      const detail = (event as CustomEvent<{ conversation_id?: unknown; message?: ConversationMessage }>)
        .detail;
      if (!detail || Number(detail.conversation_id) !== Number(conversationId)) return;
      const incoming = detail.message;
      if (!incoming || incoming.id == null) return;
      const incomingId = Number(incoming.id);
      if (!Number.isFinite(incomingId)) return;

      setMessages((current) => {
        if (current.some((message) => Number(message.id) === incomingId)) return current;
        const next = [
          ...current.filter((message) => Number(message.id) >= 0),
          { ...incoming, id: incomingId }
        ];
        const serverIds = new Set(next.map((message) => Number(message.id)));
        const locals = current.filter((message) => {
          const id = Number(message.id);
          return id < 0 || !serverIds.has(id);
        });
        return [...next, ...locals];
      });
    };

    conversationEvents.addEventListener("message", onMessage);
    return () => {
      conversationEvents.removeEventListener("message", onMessage);
    };
  }, [conversationId]);

  useEffect(() => {
    setCounterpartTyping(false);
    if (!conversationId || conversationId <= 0) return;

    let idleId: number | undefined;

    const clearIdle = () => {
      if (idleId != null) {
        window.clearTimeout(idleId);
        idleId = undefined;
      }
    };

    const onTyping = (event: Event) => {
      const detail = (event as CustomEvent<TypingPayload>).detail;
      if (!detail || Number(detail.conversation_id) !== Number(conversationId)) return;
      if (user?.id != null && Number(detail.user_id) === Number(user.id)) return;

      clearIdle();
      if (detail.typing) {
        setCounterpartTyping(true);
        idleId = window.setTimeout(() => setCounterpartTyping(false), TYPING_IDLE_MS);
        return;
      }
      setCounterpartTyping(false);
    };

    conversationEvents.addEventListener("typing", onTyping);
    return () => {
      conversationEvents.removeEventListener("typing", onTyping);
      clearIdle();
    };
  }, [conversationId, user?.id]);

  useEffect(() => {
    if (!conversationId || conversationId <= 0) return;
    if (pausePoll) return;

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
  }, [load, conversationId, pausePoll]);

  const retryLoad = useCallback(() => {
    void load("initial");
  }, [load]);

  const send = useCallback(
    async (
      content: string,
      tags?: { costume_id?: number | null; reservation_id?: number | null }
    ) => {
      const trimmed = content.trim();
      if (!conversationId || conversationId <= 0) return trimmed;
      if (!trimmed || trimmed.length > MESSAGE_MAX_LENGTH) return trimmed;
      if (sendingRef.current) return trimmed;
      if (!user?.id) return trimmed;

      const tempId = tempIdRef.current;
      tempIdRef.current -= 1;
      const optimistic: ConversationMessage = {
        id: tempId,
        conversation_id: conversationId,
        sender_id: user.id,
        content: trimmed,
        costume_id: tags?.costume_id ?? null,
        reservation_id: tags?.reservation_id ?? null,
        created_at: new Date().toISOString()
      };

      sendingRef.current = true;
      setSending(true);
      setSendError(null);
      setMessages((current) => [...current, optimistic]);

      const sentConversationId = conversationId;
      const generation = generationRef.current;

      try {
        const created = await createConversationMessage(sentConversationId, {
          content: trimmed,
          costume_id: tags?.costume_id,
          reservation_id: tags?.reservation_id
        });
        if (
          conversationIdRef.current !== sentConversationId ||
          generation !== generationRef.current
        ) {
          return null;
        }
        setMessages((current) => {
          const withoutTemp = current.filter((message) => Number(message.id) !== tempId);
          const createdId = Number(created.id);
          if (withoutTemp.some((message) => Number(message.id) === createdId)) return withoutTemp;
          return [...withoutTemp, { ...created, id: createdId }];
        });
        return null;
      } catch (error: unknown) {
        if (
          conversationIdRef.current !== sentConversationId ||
          generation !== generationRef.current
        ) {
          return trimmed;
        }
        setMessages((current) => current.filter((message) => Number(message.id) !== tempId));
        setSendError(errorMessage(error, "Unable to send message."));
        return trimmed;
      } finally {
        if (
          conversationIdRef.current === sentConversationId &&
          generation === generationRef.current
        ) {
          sendingRef.current = false;
          setSending(false);
        }
      }
    },
    [conversationId, user?.id]
  );

  return {
    messages,
    loading,
    loadError,
    sendError,
    sending,
    counterpartTyping,
    send,
    retryLoad
  };
}
