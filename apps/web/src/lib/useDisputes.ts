"use client";

import { useCallback, useEffect, useState } from "react";

import type { ReservationWithItems } from "./account";
import { listDisputes, replyToDispute, type Dispute } from "./disputes";

/** The full conversations behind a booking's problems, for either side of it. */
export function useDisputes(reservation: ReservationWithItems | undefined) {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const id = reservation?.id;
  // A new problem, or a decision on one, is worth reading again.
  const key = (reservation?.disputes ?? []).map((dispute) => `${dispute.id}:${dispute.status}`).join();

  useEffect(() => {
    if (!id || !key) return;
    let cancelled = false;
    listDisputes(id)
      .then((list) => {
        if (!cancelled) setDisputes(list);
      })
      .catch(() => {
        // The headline already says there is an open problem.
      });
    return () => {
      cancelled = true;
    };
  }, [id, key]);

  const reply = useCallback(async (dispute: Dispute, message: string) => {
    const next = await replyToDispute(dispute.reservation_id, dispute.id, message);
    setDisputes((list) => list.map((row) => (row.id === next.id ? next : row)));
  }, []);

  return { disputes: key ? disputes.filter((dispute) => dispute.reservation_id === id) : [], reply };
}
