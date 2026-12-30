"use client";

import { useState } from "react";

import { RentalActions, RentalDialogs, useTracking, type RentalDialog } from "@/components/rentals/RentalActions";
import { RiderNote } from "@/components/rentals/RiderNote";
import { FourSnaps, snapsFor } from "@/components/snap/FourSnaps";
import { HeldPhoto } from "@/components/snap/HeldPhoto";
import { Stage } from "@/components/snap/Stage";
import type { Payment, ReservationWithItems } from "@/lib/account";
import { costumeOf, isFinished, rentalStory } from "@/lib/bookingStatus";
import { mainPhoto } from "@/lib/photo";
import { shopName } from "@/lib/shop";
import { tripFromRange } from "@/lib/wearDate";

type RentalStageProps = {
  reservation: ReservationWithItems;
  payments: Payment[];
  onChanged: () => void;
};

const BEFORE_SHIPPING = ["PENDING_PAYMENT", "PENDING_VENDOR_REVIEW", "AWAITING_SURCHARGE_PAYMENT"];

/** One rental as a headline, with its four snaps underneath. */
export function RentalStage({ reservation, payments, onChanged }: RentalStageProps) {
  const [dialog, setDialog] = useState<RentalDialog>(null);
  const costume = costumeOf(reservation);
  const story = rentalStory(reservation, payments);
  const tracking = useTracking(reservation);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const snaps = snapsFor(reservation.fulfillment, trip);
  const showSnaps =
    !BEFORE_SHIPPING.includes(reservation.status) && (!isFinished(reservation) || snaps.some((snap) => snap.url));
  const next = story.move === "arrived" ? "arrived" : story.move === "send-back" ? "sentBack" : null;

  return (
    <>
      <Stage
        title={story.title}
        lead={story.lead}
        size={story.title.length > 34 ? "medium" : "big"}
        live
        aside={<HeldPhoto photo={mainPhoto(costume)} />}
      >
        <RentalActions
          reservation={reservation}
          story={story}
          tracking={tracking}
          onOpen={setDialog}
          onChanged={onChanged}
        />
      </Stage>
      <RiderNote order={tracking} />
      {showSnaps ? (
        <section aria-labelledby="four-snaps" className="shell shell-narrow pt-5">
          <h2 id="four-snaps" className="m-0 text-[28px] sm:text-4xl">Four snaps keep it fair</h2>
          <p className="m-0 mb-5 mt-1.5 max-w-[52em]">
            Everyone takes a photo when the costume changes hands. If something breaks, we can all see when.
          </p>
          <FourSnaps
            snaps={snaps}
            names={{ RENTER: "You", SHOP: shopName(costume) }}
            next={next}
            onTake={() => setDialog(next === "arrived" ? "arrived" : "send-back")}
          />
        </section>
      ) : null}
      <RentalDialogs
        reservation={reservation}
        open={dialog}
        onClose={() => setDialog(null)}
        onChanged={onChanged}
      />
    </>
  );
}
