"use client";

import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PhotoField } from "@/components/snap/PhotoField";
import { SnapDialog } from "@/components/snap/SnapDialog";
import { snapSaved } from "@/components/snap/SnapSaved";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { addressLine } from "@/lib/addresses";
import { resolveApiAsset } from "@/lib/assets";
import { costumeOf } from "@/lib/bookingStatus";
import type { LalamoveDispatchQuoteResponse } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { sendRefund } from "@/lib/refunds";
import { firstName, type Job } from "@/lib/shopDesk";
import {
  acceptReturn,
  dispatchReservation,
  previewLalamoveDispatch,
  reportDamage,
  requestReservationSurcharge,
  reviewVendorPayment
} from "@/lib/vendor";

export type JobDialogKind = "extra" | "receipt" | "pack" | "good" | "damage" | "refund";

type JobDialogProps = { kind: JobDialogKind; job: Job; onClose: () => void; onDone: () => Promise<void> };
type StepProps = Omit<JobDialogProps, "kind">;

function useSubmit({ onClose, onDone }: Pick<JobDialogProps, "onClose" | "onDone">) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(null);
    try {
      await work();
      toast(done);
      await onDone();
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't send. Try again.");
      setBusy(false);
    }
  }
  return { busy, error, submit };
}

type StepDialogProps = {
  title: string;
  about: ReactNode;
  error: string | null;
  onClose: () => void;
  children: ReactNode;
};

function StepDialog({ title, about, error, onClose, children }: StepDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{about}</DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        {children}
      </DialogContent>
    </Dialog>
  );
}

function ExtraFeeDialog({ job, onClose, onDone }: StepProps) {
  const { busy, error, submit } = useSubmit({ onClose, onDone });
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const renter = firstName(job.reservation.User?.name);
  const plan = job.reservation.fulfillment;

  return (
    <StepDialog
      title="Ask for an extra fee"
      about={`For an address that costs more to reach. ${renter} pays it before you say yes, or cancels and gets everything back.`}
      error={error}
      onClose={onClose}
    >
      {plan?.outbound_location_snapshot ? (
        <p className="m-0 rounded-2xl bg-tile px-5 py-3.5">
          <strong className="block">{plan.outside_service_area ? "Outside where you deliver" : "It goes to"}</strong>
          {addressLine(plan.outbound_location_snapshot)}
        </p>
      ) : null}
      <Field label="How much, in pesos" htmlFor="extra-amount">
        <Input
          id="extra-amount"
          type="number"
          inputMode="decimal"
          min={1}
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </Field>
      <Field label={`Tell ${renter} why`} htmlFor="extra-note">
        <Textarea
          id="extra-note"
          value={note}
          maxLength={500}
          placeholder="The courier charges more for Antipolo."
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <Button
        size="lg"
        disabled={busy || !(Number(amount) > 0) || !note.trim()}
        onClick={() =>
          submit(() => requestReservationSurcharge(job.reservation.id, { amount, note: note.trim() }), `Sent. ${renter} can pay it now.`)
        }
      >
        {busy ? "Sending" : Number(amount) > 0 ? `Ask for ${formatPeso(amount)}` : "Ask for it"}
      </Button>
    </StepDialog>
  );
}

function ReceiptDialog({ job, onClose, onDone }: StepProps) {
  const { busy, error, submit } = useSubmit({ onClose, onDone });
  const [missing, setMissing] = useState(false);
  const [note, setNote] = useState("");
  const payment = job.payment!;
  const url = payment.proof_url ? resolveApiAsset(payment.proof_url) : null;
  const [asImage, setAsImage] = useState(true);
  const renter = firstName(job.reservation.User?.name);

  return (
    <StepDialog
      title={`Did ${formatPeso(Number(payment.amount))} arrive?`}
      about="Look in your own GCash, Maya or bank app. A receipt photo isn't proof by itself."
      error={error}
      onClose={onClose}
    >
      {url && asImage ? (
        <a href={url} target="_blank" rel="noreferrer" className="block rounded-2xl bg-tile p-3">
          {/* The receipt's own size is unknown and it is private, so the image loader can't help. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={`${renter}'s receipt`}
            className="mx-auto max-h-[46vh] rounded-lg object-contain"
            onError={() => setAsImage(false)}
          />
        </a>
      ) : url ? (
        <a href={url} target="_blank" rel="noreferrer" className="font-bold">
          Open the receipt
        </a>
      ) : null}
      {missing ? (
        <>
          <Field label={`What should ${renter} fix?`} htmlFor="receipt-note" hint="They can send another receipt.">
            <Textarea
              id="receipt-note"
              value={note}
              maxLength={500}
              placeholder="We got ₱500 less than the total."
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button variant="secondary" disabled={busy} onClick={() => setMissing(false)}>
              Go back
            </Button>
            <Button
              disabled={busy || !note.trim()}
              onClick={() => submit(() => reviewVendorPayment(payment.id, "REJECTED", note.trim()), `We told ${renter}.`)}
            >
              {busy ? "Sending" : `Tell ${renter}`}
            </Button>
          </div>
        </>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Button
            disabled={busy}
            data-testid="vendor-review-approve"
            onClick={() =>
              submit(
                () => reviewVendorPayment(payment.id, "APPROVED"),
                payment.payment_purpose === "RESERVATION_ADJUSTMENT" ? "Great. Now pack it." : "Great. Now say yes to the dates."
              )
            }
          >
            {busy ? "Saving" : "Yes, it's here"}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setMissing(true)}>
            No, it isn&apos;t
          </Button>
        </div>
      )}
    </StepDialog>
  );
}

type Rider = LalamoveDispatchQuoteResponse | "loading" | "failed" | null;

function PackDialog({ job, onClose, onDone }: StepProps) {
  const { reservation } = job;
  const plan = reservation.fulfillment;
  const pickup = plan?.outbound_method === "PICKUP";
  const lalamove = !pickup && plan?.delivery_provider === "LALAMOVE";
  const [rider, setRider] = useState<Rider>(lalamove ? "loading" : null);
  const [byHand, setByHand] = useState(false);
  const renter = firstName(reservation.User?.name);

  useEffect(() => {
    if (!lalamove) return;
    let cancelled = false;
    previewLalamoveDispatch(reservation.id)
      .then((result) => {
        if (!cancelled) setRider(result);
      })
      .catch(() => {
        if (!cancelled) setRider("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [lalamove, reservation.id]);

  const quote = rider && typeof rider === "object" ? rider.quote : null;
  const books = lalamove && !byHand && Boolean(quote);

  return (
    <SnapDialog
      title={`Pack ${costumeOf(reservation)?.name ?? "it"}`}
      why="Lay out every piece and get it all in one photo. If something breaks later, this is your proof."
      submit={books ? "Book the rider" : pickup ? "It's ready to collect" : "It's on its way"}
      optional={books}
      waiting={rider === "loading" && !byHand}
      onClose={onClose}
      onSubmit={async (photo) => {
        await dispatchReservation(reservation.id, photo, lalamove && !books);
        snapSaved(photo, pickup ? `${renter} knows it's ready.` : `${renter} knows it's coming.`);
        await onDone();
      }}
    >
      {lalamove ? (
        <div className="rounded-2xl bg-cream px-5 py-4">
          {rider === "loading" && !byHand ? (
            <p className="m-0">Asking Lalamove for a price.</p>
          ) : books && quote ? (
            <p className="m-0">
              <strong>A Lalamove rider costs {formatPeso(quote.price_amount)}.</strong> The rider picks it up at your shop
              address.
            </p>
          ) : (
            <p className="m-0">
              {byHand ? "You're sending this one yourself." : "Lalamove can't take this one right now. You can send it yourself."}
            </p>
          )}
          {quote || rider === "loading" ? (
            <button
              type="button"
              onClick={() => setByHand((now) => !now)}
              className="text-link border-0 bg-transparent p-0"
            >
              {byHand ? "Book a rider instead" : "I'll send it myself"}
            </button>
          ) : null}
        </div>
      ) : plan?.outbound_location_snapshot && !pickup ? (
        <p className="m-0 rounded-2xl bg-tile px-5 py-3.5">
          <strong className="block">Send it to {plan.outbound_location_snapshot.contact_name || renter}</strong>
          {addressLine(plan.outbound_location_snapshot)}
          {plan.outbound_location_snapshot.phone_number ? (
            <span className="block">{plan.outbound_location_snapshot.phone_number}</span>
          ) : null}
        </p>
      ) : null}
    </SnapDialog>
  );
}

function RefundDialog({ job, onClose, onDone }: StepProps) {
  const { busy, error, submit } = useSubmit({ onClose, onDone });
  const [proof, setProof] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const refund = job.refund!;
  const renter = firstName(job.reservation.User?.name);

  return (
    <StepDialog
      title={`Send ${renter} ${formatPeso(Number(refund.amount))}`}
      about={`Use the account they paid you from. Ask ${renter} in the chat if you're not sure.`}
      error={error}
      onClose={onClose}
    >
      <PhotoField file={proof} onChange={setProof} prompt="Add your receipt" accept="image/*,application/pdf" testId="refund-proof-input" />
      <Field label="Anything to tell them?" htmlFor="refund-note">
        <Input
          id="refund-note"
          value={note}
          maxLength={300}
          placeholder="Sent to your GCash"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <Button
        size="lg"
        disabled={busy || !proof}
        onClick={() => submit(() => sendRefund(refund.id, proof!, note.trim() || undefined), `${renter} will say when it lands.`)}
      >
        {busy ? "Sending" : "I sent it"}
      </Button>
    </StepDialog>
  );
}

function ReturnDialog({ job, onClose, onDone, damaged }: StepProps & { damaged: boolean }) {
  const { reservation } = job;
  const [message, setMessage] = useState("");
  const plan = reservation.fulfillment;
  const deposit = Number(reservation.deposit_amount ?? 0);
  const name = costumeOf(reservation)?.name ?? "it";
  const already = reservation.status === "RETURNED";
  const packed = plan?.outbound_dispatch_proof_url
    ? { label: "When you packed it", url: plan.outbound_dispatch_proof_url }
    : null;

  if (damaged) {
    return (
      <SnapDialog
        title={`What's wrong with ${name}?`}
        why="SnapCos compares the photos and hears both sides. The deposit stays put until we decide."
        submit="Tell SnapCos"
        compare={packed}
        optional={already}
        onClose={onClose}
        onSubmit={async (photo) => {
          if (!message.trim()) throw new Error("Tell us what's wrong.");
          await reportDamage(reservation.id, photo, message.trim());
          toast("Reported. We'll look at the photos and message you.");
          await onDone();
        }}
      >
        <Field label="What happened?" htmlFor="damage">
          <Textarea
            id="damage"
            value={message}
            maxLength={2000}
            placeholder="The left shoulder plate is cracked."
            onChange={(event) => setMessage(event.target.value)}
          />
        </Field>
      </SnapDialog>
    );
  }

  return (
    <SnapDialog
      title={`${name} is fine?`}
      why={
        deposit
          ? reservation.checkout_method === "RECEIPT"
            ? `This finishes the rental. Next you send their ${formatPeso(deposit)} deposit back.`
            : `This finishes the rental and sends their ${formatPeso(deposit)} deposit back.`
          : "This finishes the rental."
      }
      submit="All good"
      compare={packed}
      optional
      onClose={onClose}
      onSubmit={async (photo) => {
        await acceptReturn(reservation.id, photo);
        snapSaved(photo, "Finished. It's ready for the next one.");
        await onDone();
      }}
    />
  );
}

export function JobDialog({ kind, ...step }: JobDialogProps) {
  switch (kind) {
    case "extra":
      return <ExtraFeeDialog {...step} />;
    case "receipt":
      return <ReceiptDialog {...step} />;
    case "pack":
      return <PackDialog {...step} />;
    case "refund":
      return <RefundDialog {...step} />;
    default:
      return <ReturnDialog {...step} damaged={kind === "damage"} />;
  }
}
