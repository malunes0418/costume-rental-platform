"use client";

import { useCallback, useEffect, useState } from "react";

import type { ReservationWithItems } from "./account";
import { listDisputes, replyToDispute, type Dispute } from "./disputes";

/** The full conversations behind a booking's problems, for either side of it. */
export function useDisputes(reservation: ReservationWithItems | undefined) {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const id = reservation?.id;
  // A new problem, or a decision on one, is worth reading again.
  const key = (reservation?.disputes ?? []).map((dispute) => `${dispute.id}:${dispute.status}`).join();

  useEffect(() => {
    if (!id || !key) return;
    let cancelled = false;
    listDisputes(id)
      .then((list) => {
        if (cancelled) return;
        setDisputes(list);
        setFailedKey(null);
      })
      .catch(() => {
        if (!cancelled) setFailedKey(`${id}/${key}`);
      });
    return () => {
      cancelled = true;
    };
  }, [id, key, attempt]);

  const reply = useCallback(async (dispute: Dispute, message: string) => {
    const next = await replyToDispute(dispute.reservation_id, dispute.id, message);
    setDisputes((list) => list.map((row) => (row.id === next.id ? next : row)));
  }, []);

  const retry = useCallback(() => {
    setFailedKey(null);
    setAttempt((count) => count + 1);
  }, []);

  return {
    disputes: key ? disputes.filter((dispute) => dispute.reservation_id === id) : [],
    /** The messages about the problem didn't load, so the page has to say so. */
    failed: Boolean(key) && failedKey === `${id}/${key}`,
    retry,
    reply
  };
}
