"use client";

import { useState, type FormEvent } from "react";

import { StatusPill } from "@/components/snap/StatusPill";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/input";
import { isOpenDispute, type Dispute, type DisputeSide } from "@/lib/disputes";
import { formatPeso } from "@/lib/money";
import { cn } from "@/lib/utils";
import { snapTime } from "@/lib/wearDate";

type DisputeThreadProps = {
  dispute: Dispute;
  viewer: DisputeSide;
  onReply: (message: string, teamOnly: boolean) => Promise<void>;
  /** Said instead of the usual title. */
  title?: string;
  className?: string;
};

export function DisputeThread({ dispute, viewer, onReply, title, className }: DisputeThreadProps) {
  const [draft, setDraft] = useState("");
  const [teamOnly, setTeamOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = isOpenDispute(dispute);
  const names: Record<DisputeSide, string> = {
    RENTER: dispute.renter.name ?? "The renter",
    SHOP: dispute.shop.name ?? "The shop",
    SNAPCOS: "SnapCos"
  };

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onReply(draft.trim(), teamOnly);
      setDraft("");
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't send. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="The problem" className={cn("grid gap-4", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="m-0 text-[30px]">{title ?? (open ? "Sorting it out" : "How it was settled")}</h2>
        {title ? null : <StatusPill tone={open ? "act" : "quiet"}>{open ? "SnapCos is on it" : "Settled"}</StatusPill>}
      </div>
      <ol className="m-0 grid max-w-3xl list-none gap-2.5 p-0">
        {dispute.messages.map((message) => {
          const mine = message.side === viewer;
          return (
            <li
              key={message.id}
              className={cn(
                "w-fit max-w-[92%] rounded-[20px] px-[18px] py-3 sm:max-w-[80%]",
                message.is_internal
                  ? "bg-cream"
                  : mine
                    ? "ml-auto bg-coral text-ink"
                    : message.side === "SNAPCOS"
                      ? "bg-ink text-white"
                      : "bg-tile"
              )}
            >
              <span className="block text-sm font-bold">
                {mine ? "You" : names[message.side]}
                {message.is_internal ? ", for the team only" : ""}
                <span className="font-normal">, {snapTime(message.created_at)}</span>
              </span>
              <span className="whitespace-pre-line break-words">{message.body}</span>
            </li>
          );
        })}
      </ol>
      {open ? (
        <form onSubmit={send} className="grid max-w-3xl gap-3">
          <label htmlFor={`dispute-${dispute.id}`} className="font-bold">
            {viewer === "SNAPCOS" ? "Write to them" : "Add to it"}
          </label>
          <Textarea
            id={`dispute-${dispute.id}`}
            value={draft}
            maxLength={2000}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={viewer === "SNAPCOS" ? "Both sides will see this" : "Say what you saw and when"}
          />
          {viewer === "SNAPCOS" ? (
            <label className="flex w-fit items-center gap-3 py-1">
              <Checkbox checked={teamOnly} onCheckedChange={(value) => setTeamOnly(value === true)} />
              Only show this to the team
            </label>
          ) : null}
          {error ? (
            <p role="alert" className="m-0 font-bold text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="ink" className="justify-self-start" disabled={busy || !draft.trim()}>
            {busy ? "Sending" : "Send"}
          </Button>
        </form>
      ) : (
        <div className="max-w-3xl rounded-3xl bg-gold px-6 py-5">
          {dispute.resolution_note ? <p className="m-0 text-[17px]">{dispute.resolution_note}</p> : null}
          <ul className="m-0 mt-2 list-none p-0 font-semibold">
            {Number(dispute.booking.deposit_amount) && dispute.deposit_to_shop !== null ? (
              <li>
                {dispute.deposit_to_shop
                  ? `${formatPeso(dispute.deposit_to_shop)} of the ${formatPeso(dispute.booking.deposit_amount)} deposit goes to ${names.SHOP}.`
                  : `The whole ${formatPeso(dispute.booking.deposit_amount)} deposit goes back to ${viewer === "RENTER" ? "you" : names.RENTER}.`}
              </li>
            ) : null}
            {Number(dispute.rental_refund) ? (
              <li>
                {formatPeso(Number(dispute.rental_refund))} of the rental goes back to{" "}
                {viewer === "RENTER" ? "you" : names.RENTER}.
              </li>
            ) : null}
          </ul>
        </div>
      )}
    </section>
  );
}
