"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { useTracking } from "@/components/rentals/RentalActions";
import { RiderNote } from "@/components/rentals/RiderNote";
import { JobButtons } from "@/components/shop/JobCard";
import { ShopRentalDetails } from "@/components/shop/ShopRentalDetails";
import { DisputeThread } from "@/components/snap/DisputeThread";
import { FourSnaps, snapsFor } from "@/components/snap/FourSnaps";
import { HeldPhoto } from "@/components/snap/HeldPhoto";
import { ProblemDialog } from "@/components/snap/ProblemDialog";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { canReportProblem, costumeOf, extraToPay } from "@/lib/bookingStatus";
import { openDispute } from "@/lib/disputes";
import { useMessenger } from "@/lib/MessengerContext";
import { mainPhoto } from "@/lib/photo";
import { firstName, jobsFor, shopNews, shortName } from "@/lib/shopDesk";
import { useShop } from "@/lib/ShopContext";
import { useDisputes } from "@/lib/useDisputes";
import { waiveReservationAdjustment, type ShopReservation } from "@/lib/vendor";
import { tripFromRange } from "@/lib/wearDate";

const BEFORE_PACKING = ["PENDING_PAYMENT", "PENDING_VENDOR_REVIEW", "AWAITING_SURCHARGE_PAYMENT"];

export default function ShopRentalPage() {
  const { id } = useParams<{ id: string }>();
  const { reservations } = useShop();
  const reservation = reservations.find((row) => String(row.id) === id);

  if (!reservation) {
    return (
      <Stage tone="ink" title="We can't find that rental" lead="It may belong to another shop.">
        <Link href="/vendor/reservations" className={buttonVariants({ size: "lg" })}>
          See your rentals
        </Link>
      </Stage>
    );
  }
  return <ShopRental reservation={reservation} />;
}

function ShopRental({ reservation }: { reservation: ShopReservation }) {
  const { profile, refresh } = useShop();
  const { openThread } = useMessenger();
  const { disputes, failed: disputesFailed, retry: retryDisputes, reply } = useDisputes(reservation);
  const tracking = useTracking(reservation);
  const [reporting, setReporting] = useState(false);
  const [waiving, setWaiving] = useState(false);

  const costume = costumeOf(reservation);
  const renter = firstName(reservation.User?.name);
  const job = jobsFor(reservation, profile.fee_rate)[0];
  const extra = reservation.status === "AWAITING_SURCHARGE_PAYMENT" ? extraToPay(reservation) : null;
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const snaps = snapsFor(reservation.fulfillment, trip);
  const showSnaps =
    !BEFORE_PACKING.includes(reservation.status) &&
    (!["CANCELLED", "REJECTED_BY_VENDOR", "COMPLETED"].includes(reservation.status) || snaps.some((snap) => snap.url));
  const title = job?.title ?? costume?.name ?? "Rental";
  // Once a costume is on its way back, "Report damage" sits next to "All good" instead.
  const canReport = canReportProblem(reservation) && job?.kind !== "check";

  async function message() {
    if (!reservation.User) return;
    try {
      await openThread({ as: "vendor", renter_user_id: reservation.User.id, reservation_id: reservation.id }, renter);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "The chat didn't open. Try again.");
    }
  }

  async function waive() {
    if (!extra) return;
    setWaiving(true);
    try {
      await waiveReservationAdjustment(reservation.id, extra.id);
      toast(`${renter} doesn't have to pay it. Say yes to the booking when you're ready.`);
      await refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't save. Try again.");
    } finally {
      setWaiving(false);
    }
  }

  return (
    <>
      <Stage
        tone="ink"
        title={title}
        lead={job?.lead ?? shopNews(reservation)}
        size={title.length > 34 ? "medium" : "big"}
        live
        aside={<HeldPhoto photo={mainPhoto(costume)} handClassName="text-coral" />}
      >
        {job ? <JobButtons job={job} onInk /> : null}
        {extra && !job ? (
          <ConfirmButton
            variant="default"
            size="lg"
            disabled={waiving}
            title="Drop the extra fee?"
            description={`${renter} won't have to pay it, and the booking comes back to you for a yes.`}
            confirmLabel="Drop it"
            onConfirm={() => void waive()}
          >
            Drop the extra fee
          </ConfirmButton>
        ) : null}
        {tracking?.share_link ? (
          <a href={tracking.share_link} target="_blank" rel="noreferrer" className={buttonVariants({ size: "lg", variant: "gold" })}>
            Follow the rider
          </a>
        ) : null}
        <Button variant={job || extra ? "link" : "default"} size="lg" onClick={message} data-testid="message-renter">
          Message {renter}
        </Button>
      </Stage>
      <RiderNote order={tracking} />
      <main className="shell shell-narrow grid grid-cols-1 gap-12 pb-16 pt-6">
        {disputesFailed ? (
          <LoadFailure message="We couldn't load what was said about the problem." onRetry={retryDisputes} />
        ) : null}
        {disputes.map((dispute) => (
          <DisputeThread key={dispute.id} dispute={dispute} viewer="SHOP" onReply={(text) => reply(dispute, text)} />
        ))}
        {showSnaps ? (
          <section>
            <h2 className="m-0 mb-5 text-[28px] sm:text-4xl">Four snaps keep it fair</h2>
            <FourSnaps snaps={snaps} names={{ RENTER: shortName(reservation.User?.name), SHOP: "You" }} />
          </section>
        ) : null}
        <ShopRentalDetails reservation={reservation} feeRate={profile.fee_rate} />
        <div className="flex flex-wrap gap-x-7">
          <Link href="/vendor/reservations" className="text-link">
            All your rentals
          </Link>
          {canReport ? (
            <button type="button" className="text-link border-0 bg-transparent" onClick={() => setReporting(true)}>
              Something&apos;s wrong
            </button>
          ) : null}
        </div>
      </main>
      {reporting ? (
        <ProblemDialog
          title={`What's wrong with ${costume?.name ?? "this rental"}?`}
          onClose={() => setReporting(false)}
          onSubmit={async (text) => {
            await openDispute(reservation.id, text);
            toast("Reported. We'll look into it and message you.");
            await refresh();
          }}
        />
      ) : null}
    </>
  );
}
