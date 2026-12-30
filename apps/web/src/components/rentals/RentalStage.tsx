"use client";

import { useState } from "react";

import { RentalActions, RentalDialogs, useTracking, type RentalDialog } from "@/components/rentals/RentalActions";
import { SnapHand, Sparkle } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { FourSnaps, snapsFor } from "@/components/snap/FourSnaps";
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
        aside={
          <div aria-hidden="true" className="relative h-[232px] w-[270px] shrink-0 lg:h-[372px] lg:w-[434px]">
            <div className="absolute left-3 top-2 w-[166px] -rotate-3 rounded-[14px] bg-white p-1.5 lg:left-5 lg:w-[266px] lg:p-2.5">
              <CostumePhoto photo={mainPhoto(costume)} alt="" eager className="rounded-md" />
            </div>
            <Sparkle className="absolute left-[182px] top-0 size-10 text-gold lg:left-[292px] lg:size-16" />
            <SnapHand className="absolute left-[153px] top-[39px] h-[214px] lg:left-[246px] lg:top-[62px] lg:h-[343px]" />
          </div>
        }
      >
        <RentalActions
          reservation={reservation}
          story={story}
          tracking={tracking}
          onOpen={setDialog}
          onChanged={onChanged}
        />
      </Stage>
      {tracking?.driver_name ? (
        <p className="shell shell-narrow m-0 pt-4">
          <strong>{tracking.driver_name}</strong> has it
          {tracking.driver_phone ? (
            <>
              . Call{" "}
              <a href={`tel:${tracking.driver_phone}`} className="font-bold">
                {tracking.driver_phone}
              </a>
            </>
          ) : null}
          .
        </p>
      ) : null}
      {showSnaps ? (
        <section className="shell shell-narrow pt-5">
          <h2 className="m-0 text-[28px] sm:text-4xl">Four snaps keep it fair</h2>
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
