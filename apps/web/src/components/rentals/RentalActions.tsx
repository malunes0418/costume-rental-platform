"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PayExtraDialog } from "@/components/rentals/PayExtraDialog";
import { ProblemDialog } from "@/components/snap/ProblemDialog";
import { SnapDialog } from "@/components/snap/SnapDialog";
import { snapSaved } from "@/components/snap/SnapSaved";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  cancelReservation,
  confirmReservationReceived,
  initiateReservationReturn,
  type ReservationWithItems
} from "@/lib/account";
import {
  amountPaid,
  canCancel,
  canReportProblem,
  costumeOf,
  extraToPay,
  type RentalStory
} from "@/lib/bookingStatus";
import { openDispute } from "@/lib/disputes";
import type { DeliveryOrder } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { useMessenger } from "@/lib/MessengerContext";
import { shopName } from "@/lib/shop";
import { getReservationDelivery } from "@/lib/vendor";
import { ConfirmButton } from "@/components/ui/confirm-button";

export type RentalDialog = "arrived" | "send-back" | "pay-extra" | "problem" | null;

/** The courier's own tracking page, when there is a live order. */
export function useTracking(reservation: ReservationWithItems | undefined) {
  const [tracking, setTracking] = useState<{ id: number; status: string; order: DeliveryOrder | null } | null>(null);
  const id = reservation?.id;
  const status = reservation?.status;
  const live =
    reservation?.fulfillment?.delivery_provider === "LALAMOVE" &&
    (status === "DELIVERY_SCHEDULED" || status === "RETURN_PENDING");

  useEffect(() => {
    if (!live || !id || !status) return;
    let cancelled = false;
    getReservationDelivery(id)
      .then(({ outbound, return: back }) => {
        if (!cancelled) setTracking({ id, status, order: status === "RETURN_PENDING" ? back : outbound });
      })
      .catch(() => {
        // Tracking is extra. The rest of the page works without it.
      });
    return () => {
      cancelled = true;
    };
  }, [id, status, live]);

  return live && tracking?.id === id && tracking?.status === status ? tracking.order : null;
}

type RentalActionsProps = {
  reservation: ReservationWithItems;
  story: RentalStory;
  tracking: DeliveryOrder | null;
  onOpen: (dialog: RentalDialog) => void;
  onChanged: () => void;
};

/** The buttons under the headline: the one thing to do, then the shop. */
export function RentalActions({ reservation, story, tracking, onOpen, onChanged }: RentalActionsProps) {
  const { openThread } = useMessenger();
  const costume = costumeOf(reservation);
  const shop = shopName(costume);
  const shopId = Number(costume?.owner?.id ?? costume?.owner_id ?? 0);
  const [cancelling, setCancelling] = useState(false);
  const paid = reservation.status !== "PENDING_PAYMENT";

  async function cancel() {
    setCancelling(true);
    try {
      await cancelReservation(reservation.id);
      toast(paid ? "Cancelled. Your money is on its way back." : "Cancelled.");
      onChanged();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't cancel. Try again.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <>
      {story.move === "pay" ? (
        <Link href="/cart" className={buttonVariants({ variant: "ink", size: "lg" })}>
          Pay for it
        </Link>
      ) : null}
      {story.move === "pay-extra" ? (
        <Button variant="ink" size="lg" className="max-sm:px-6" onClick={() => onOpen("pay-extra")}>
          Pay {formatPeso(Number(extraToPay(reservation)?.amount ?? 0))}
        </Button>
      ) : null}
      {story.move === "arrived" ? (
        <Button variant="ink" size="lg" className="max-sm:px-6" onClick={() => onOpen("arrived")}>
          It&apos;s here
        </Button>
      ) : null}
      {story.move === "send-back" ? (
        <Button variant="ink" size="lg" className="max-sm:px-6" onClick={() => onOpen("send-back")}>
          Send it back
        </Button>
      ) : null}
      {tracking?.share_link ? (
        <a
          href={tracking.share_link}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "paper", size: "lg", className: "max-sm:px-5" })}
        >
          Track the courier
        </a>
      ) : null}
      {shopId && costume ? (
        <Button
          variant="paper"
          size="lg"
          className="h-auto whitespace-normal py-3 max-sm:px-5"
          onClick={() =>
            openThread(
              { as: "renter", vendor_user_id: shopId, costume_id: costume.id, reservation_id: reservation.id },
              shop
            ).catch((error: unknown) =>
              toast.error(error instanceof Error ? error.message : "The chat didn't open. Try again.")
            )
          }
        >
          <span className="sm:hidden">Message shop</span>
          <span className="max-sm:hidden">Message {shop}</span>
        </Button>
      ) : null}
      {canCancel(reservation) ? (
        <ConfirmButton
          className="text-link border-0 bg-transparent px-2"
          disabled={cancelling}
          title="Cancel this rental?"
          description={
            paid
              ? `You'll get all ${formatPeso(amountPaid(reservation))} back.`
              : "Someone else can book these dates straight away."
          }
          confirmLabel="Cancel it"
          onConfirm={() => void cancel()}
        >
          Cancel this rental
        </ConfirmButton>
      ) : null}
      {canReportProblem(reservation) ? (
        <button type="button" className="text-link border-0 bg-transparent px-2" onClick={() => onOpen("problem")}>
          Something&apos;s wrong
        </button>
      ) : null}
    </>
  );
}

type RentalDialogsProps = {
  reservation: ReservationWithItems;
  open: RentalDialog;
  onClose: () => void;
  onChanged: () => void;
};

export function RentalDialogs({ reservation, open, onClose, onChanged }: RentalDialogsProps) {
  const name = costumeOf(reservation)?.name ?? "the costume";
  const plan = reservation.fulfillment;

  if (open === "arrived") {
    return (
      <SnapDialog
        title="It's here! Snap it first."
        why="Get the whole costume in. This is your proof of how it arrived."
        submit="Save my snap"
        compare={plan?.outbound_dispatch_proof_url ? { label: "When it was packed", url: plan.outbound_dispatch_proof_url } : null}
        onClose={onClose}
        onSubmit={async (photo) => {
          await confirmReservationReceived(reservation.id, photo!);
          snapSaved(photo, "Saved. Enjoy it!");
          onChanged();
        }}
      />
    );
  }
  if (open === "send-back") {
    return (
      <SnapDialog
        title="One last snap"
        why="Lay it all out before it goes in the box. This is your proof of how you sent it."
        submit="It's going back"
        compare={plan?.renter_received_proof_url ? { label: "When it arrived", url: plan.renter_received_proof_url } : null}
        onClose={onClose}
        onSubmit={async (photo) => {
          const { delivery_order } = await initiateReservationReturn(reservation.id, photo!);
          const noRider = plan?.delivery_provider === "LALAMOVE" && plan.return_method === "DELIVERY" && !delivery_order;
          if (noRider) {
            toast("Saved. We couldn't get you a rider, so ask the shop how to send it.", { duration: 12_000 });
          } else {
            snapSaved(photo, "Saved. The shop knows it's coming.");
          }
          onChanged();
        }}
      />
    );
  }
  if (open === "pay-extra") {
    return <PayExtraDialog reservation={reservation} onClose={onClose} onPaid={onChanged} />;
  }
  if (open === "problem") {
    return (
      <ProblemDialog
        title={`Something's wrong with ${name}?`}
        onClose={onClose}
        onSubmit={async (message) => {
          await openDispute(reservation.id, message);
          toast("Reported. We'll look at the photos and message you.");
          onChanged();
        }}
      />
    );
  }
  return null;
}
