"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Choices } from "@/components/snap/Choices";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { adminDecideDispute } from "@/lib/admin";
import type { Dispute } from "@/lib/disputes";
import { formatPeso } from "@/lib/money";
import { decisionLines, disputeAsk, readPesos } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";

type Split = "renter" | "part" | "shop";

/** Where the money goes, and what both sides are told. */
export function DecisionPanel({ dispute, onDecided }: { dispute: Dispute; onDecided: () => void }) {
  const { refresh } = useTeam();
  const ask = disputeAsk(dispute);
  const [split, setSplit] = useState<Split>("renter");
  const [part, setPart] = useState("");
  const [rentalBack, setRentalBack] = useState("");
  const [ending, setEnding] = useState(false);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const renter = dispute.renter.name ?? "the renter";
  const shop = dispute.shop.name ?? "the shop";
  const end = dispute.booking.status === "RETURNED" || (ask.canEnd && ending);
  const decidesDeposit = ask.deposit > 0 && end;
  const toShop = !decidesDeposit || split === "renter" ? 0 : split === "shop" ? ask.deposit : readPesos(part, ask.deposit);
  const rental = readPesos(rentalBack, ask.rental);
  const outcome =
    toShop !== null && rental !== null ? decisionLines({ deposit: ask.deposit, end, toShop, rental }, { renter, shop }) : [];

  function check(event: FormEvent) {
    event.preventDefault();
    if (toShop !== null && rental !== null && note.trim()) setAsking(true);
  }

  async function decide() {
    if (toShop === null || rental === null || !note.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await adminDecideDispute(dispute.id, {
        deposit_to_shop: toShop,
        rental_refund: rental,
        note: note.trim(),
        end_booking: end
      });
      toast("Decided. We told them both.");
      refresh();
      onDecided();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={check} className="grid gap-4 rounded-3xl bg-cream px-5 py-6 sm:px-6 [&_input]:bg-white [&_textarea]:bg-white">
      <h2 className="m-0 text-[27px]">Your call</h2>
      {ask.canEnd ? (
        <label className="flex items-start gap-3">
          <Checkbox checked={ending} onCheckedChange={(value) => setEnding(value === true)} className="mt-0.5" />
          <span>
            <strong className="block">Finish the booking now</strong>
            For when the costume isn&apos;t coming back, or both sides are done.
          </span>
        </label>
      ) : null}
      {decidesDeposit ? (
        <div className="grid gap-3">
          <Choices
            label={`Who gets the ${formatPeso(ask.deposit)} deposit?`}
            options={[
              { value: "renter", label: "The renter" },
              { value: "part", label: "Split it" },
              { value: "shop", label: "The shop" }
            ]}
            value={split}
            onChange={setSplit}
          />
          {split === "part" ? (
            <Field
              label={`Pesos to ${shop}`}
              htmlFor="to-shop"
              error={toShop === null ? `Between 0 and ${formatPeso(ask.deposit)}` : undefined}
            >
              <Input
                id="to-shop"
                inputMode="decimal"
                value={part}
                aria-invalid={toShop === null}
                onChange={(event) => setPart(event.target.value)}
              />
            </Field>
          ) : null}
        </div>
      ) : null}
      <Field
        label="Give back some of the rental"
        htmlFor="rental-back"
        hint={`Up to ${formatPeso(ask.rental)}. Leave it empty for none.`}
        error={rental === null ? `Between 0 and ${formatPeso(ask.rental)}` : undefined}
      >
        <Input
          id="rental-back"
          inputMode="decimal"
          value={rentalBack}
          placeholder="0"
          aria-invalid={rental === null}
          onChange={(event) => setRentalBack(event.target.value)}
        />
      </Field>
      <Field label="What you decided, and why" htmlFor="decision-note">
        <Textarea
          id="decision-note"
          value={note}
          maxLength={4000}
          placeholder="Both sides will see this"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      {outcome.length ? (
        <ul aria-live="polite" className="m-0 list-none p-0 font-semibold">
          {outcome.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 font-bold text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="ink" size="lg" disabled={busy || !note.trim() || toShop === null || rental === null}>
        {busy ? "Saving" : "Save and tell them both"}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Decide it like this?"
        description="Both sides hear about it right away, and you can't change it afterwards."
        confirmLabel="Yes, decide it"
        cancelLabel="Go back"
        onConfirm={() => void decide()}
      >
        {outcome.length ? (
          <ul className="m-0 grid list-none gap-1 rounded-2xl bg-cream px-5 py-4 font-semibold">
            {outcome.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </form>
  );
}
