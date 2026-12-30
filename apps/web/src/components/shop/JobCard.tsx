"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { JobDialog, type JobDialogKind } from "@/components/shop/JobDialog";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { amountPaid, costumeOf } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { firstName, type Job } from "@/lib/shopDesk";
import { useShop } from "@/lib/ShopContext";
import { approveReservation, rejectReservation } from "@/lib/vendor";

/** The buttons for one job. Used on cards and at the top of a rental. */
type JobButtonsProps = {
  job: Job;
  onInk?: boolean;
  /** The one to do first gets the coral button. */
  lead?: boolean;
};

export function JobButtons({ job, onInk = false, lead = true }: JobButtonsProps) {
  const { refresh } = useShop();
  const [open, setOpen] = useState<JobDialogKind | null>(null);
  const [busy, setBusy] = useState(false);
  const { reservation, kind } = job;
  const main = lead ? "default" : "ink";
  const second = onInk ? "secondary" : "paper";
  const size = onInk ? "lg" : "default";
  const tight = onInk ? undefined : "px-3";

  async function run(work: Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work;
      toast(done);
      await refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {kind === "decide" ? (
        <>
          <Button
            variant={main}
            size={size}
            disabled={busy}
            data-testid="vendor-reservation-approve"
            onClick={() => run(approveReservation(reservation.id), "Approved. Pack it in time.")}
          >
            Approve
          </Button>
          <ConfirmButton
            variant={second}
            size={size}
            className={tight}
            disabled={busy}
            data-testid="vendor-reservation-reject"
            title={`Say no to ${firstName(reservation.User?.name)}?`}
            description={
              reservation.checkout_method === "RECEIPT"
                ? `They already paid you, so you'll need to send ${formatPeso(amountPaid(reservation))} back.`
                : `SnapCos sends their ${formatPeso(amountPaid(reservation))} back.`
            }
            confirmLabel="Decline"
            onConfirm={() => void run(rejectReservation(reservation.id), "Declined.")}
          >
            Decline
          </ConfirmButton>
          {reservation.fulfillment?.outbound_method === "DELIVERY" ? (
            <button
              type="button"
              className={`text-link border-0 bg-transparent ${onInk ? "text-lg font-bold" : "-mb-2 col-span-full justify-center"}`}
              onClick={() => setOpen("extra")}
            >
              Ask for an extra fee
            </button>
          ) : null}
        </>
      ) : null}
      {kind === "receipt" ? (
        <Button variant={main} size={size} className="col-span-full" onClick={() => setOpen("receipt")}>
          See the receipt
        </Button>
      ) : null}
      {kind === "pack" ? (
        <Button variant={main} size={size} className="col-span-full" onClick={() => setOpen("pack")}>
          Add packing snap
        </Button>
      ) : null}
      {kind === "check" ? (
        <>
          <Button variant={main} size={size} onClick={() => setOpen("good")}>
            All good
          </Button>
          <Button variant={second} size={size} className={tight} onClick={() => setOpen("damage")}>
            Report damage
          </Button>
        </>
      ) : null}
      {kind === "refund" ? (
        <Button variant={main} size={size} className="col-span-full" onClick={() => setOpen("refund")}>
          I sent it
        </Button>
      ) : null}
      {open ? <JobDialog kind={open} job={job} onClose={() => setOpen(null)} onDone={refresh} /> : null}
    </>
  );
}

export function JobCard({ job, lead = false }: { job: Job; lead?: boolean }) {
  const costume = costumeOf(job.reservation);
  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-[22px] bg-tile p-3.5">
      <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-4">
        <CostumePhoto photo={mainPhoto(costume)} alt="" className="self-start" />
        <div className="min-w-0">
          <h3 className="m-0 break-words pt-1 text-[26px] leading-[1.02]">
            <Link href={`/vendor/reservations/${job.reservation.id}`} className="no-underline hover:underline">
              {job.title}
            </Link>
          </h3>
          <p className="m-0 mt-2 text-[15px]">{job.lead}</p>
        </div>
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2">
        <JobButtons job={job} lead={lead} />
      </div>
    </article>
  );
}
