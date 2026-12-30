"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { myReservations } from "./account";
import { openConversation } from "./conversations";
import { useMessenger } from "./MessengerContext";
import { collectReservationPickerCostumes, type ReservationPickerCostume } from "./reservationChatMeta";
import { listVendorReservations } from "./vendor";

type Booking = { id: number; costumes: ReservationPickerCostume[]; renterUserId: number | null };

const FAILED = "That conversation didn't open. Try again.";

async function findBooking(reservationId: number, shopId: number | null): Promise<Booking | null> {
  if (shopId) {
    const row = (await listVendorReservations()).find((item) => Number(item.id) === reservationId);
    const renterUserId = Number(row?.user_id);
    if (!row || !(renterUserId > 0)) return null;
    return { id: reservationId, renterUserId, costumes: collectReservationPickerCostumes(row.items, shopId) };
  }
  const row = (await myReservations()).find((item) => Number(item.id) === reservationId);
  if (!row) return null;
  return { id: reservationId, renterUserId: null, costumes: collectReservationPickerCostumes(row.items) };
}

/** `/messages?reservation=12` opens the chat about that booking, asking which costume if there are several. */
export function useReservationThread(
  reservationId: number | null,
  userId: number | undefined,
  basePath: "/messages" | "/vendor/messages"
) {
  const router = useRouter();
  const { refreshInbox } = useMessenger();
  const asShop = basePath === "/vendor/messages";
  const [asking, setAsking] = useState<Booking | null>(null);
  const started = useRef<number | null>(null);

  const open = useCallback(
    async (booking: Booking, costume: ReservationPickerCostume) => {
      const shared = { reservation_id: booking.id, costume_id: costume.id };
      const opened = await openConversation(
        booking.renterUserId
          ? { as: "vendor", renter_user_id: booking.renterUserId, ...shared }
          : { as: "renter", vendor_user_id: costume.ownerId, ...shared }
      );
      await refreshInbox();
      router.replace(`${basePath}?c=${opened.conversation.id}`);
    },
    [basePath, refreshInbox, router]
  );

  const fail = useCallback(() => {
    toast.error(FAILED);
    router.replace(basePath);
  }, [basePath, router]);

  useEffect(() => {
    if (!userId || !reservationId || started.current === reservationId) return;
    let cancelled = false;
    started.current = reservationId;
    findBooking(reservationId, asShop ? userId : null)
      .then(async (booking) => {
        if (cancelled) return;
        if (!booking?.costumes.length) return fail();
        if (booking.costumes.length > 1) return setAsking(booking);
        await open(booking, booking.costumes[0]);
      })
      .catch(() => {
        if (!cancelled) fail();
      });
    return () => {
      cancelled = true;
      started.current = null;
    };
  }, [asShop, fail, open, reservationId, userId]);

  const booking = asking && asking.id === reservationId ? asking : null;

  return {
    opening: Boolean(reservationId) && !booking,
    costumes: booking?.costumes ?? [],
    pick(costumeId: number) {
      const costume = booking?.costumes.find((item) => item.id === costumeId);
      if (booking && costume) void open(booking, costume).catch(fail);
    },
    dismiss() {
      setAsking(null);
      router.replace(basePath);
    }
  };
}
