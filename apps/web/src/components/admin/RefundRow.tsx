"use client";

import { useState } from "react";
import { toast } from "sonner";

import { TeamRow } from "@/components/admin/TeamRow";
import { NoteDialog } from "@/components/snap/NoteDialog";
import { Button } from "@/components/ui/button";
import { adminRetryRefund, adminSettleRefund, type AdminRefund } from "@/lib/admin";
import { resolveApiAsset } from "@/lib/assets";
import { formatPeso } from "@/lib/money";
import { useTeam } from "@/lib/TeamContext";
import { refundStory } from "@/lib/teamDesk";

export function RefundRow({ refund, onDone }: { refund: AdminRefund; onDone: () => void }) {
  const { run, refresh } = useTeam();
  const [busy, setBusy] = useState(false);
  const [settling, setSettling] = useState(false);
  const story = refundStory(refund);
  const renter = refund.renter?.name ?? "the renter";
  const money = formatPeso(refund.amount);

  async function retry() {
    setBusy(true);
    await run(async () => {
      const result = await adminRetryRefund(refund.id);
      if (result.status === "NEEDS_ACTION") throw new Error(`PayMongo said no again. ${result.failure_reason ?? ""}`.trim());
    }, "Asked PayMongo again.");
    onDone();
    setBusy(false);
  }

  return (
    <>
      <TeamRow
        title={`${money} to ${renter}`}
        href={`/admin/reservations/${refund.reservation_id}`}
        label={story.label}
        actions={
          <>
            {story.canRetry ? (
              <Button variant="ink" disabled={busy} onClick={retry}>
                {busy ? "Asking" : "Try PayMongo again"}
              </Button>
            ) : null}
            {story.canSettle ? (
              <Button variant="secondary" disabled={busy} onClick={() => setSettling(true)}>
                {refund.method === "SHOP" ? "It arrived" : "I sent it by hand"}
              </Button>
            ) : null}
          </>
        }
      >
        <p className="m-0">{story.about}</p>
        <p className="m-0 text-muted-foreground">
          {story.news}{" "}
          {refund.proof_url ? (
            <a href={resolveApiAsset(refund.proof_url)} target="_blank" rel="noreferrer" className="font-bold text-ink">
              See the receipt
            </a>
          ) : null}
          {refund.method === "PAYMONGO" && refund.paymongo_payment_id ? (
            <span className="block break-all">PayMongo payment {refund.paymongo_payment_id}</span>
          ) : null}
        </p>
      </TeamRow>
      {settling ? (
        <NoteDialog
          title={refund.method === "SHOP" ? `Did ${money} reach ${renter}?` : `Did you send ${money} to ${renter}?`}
          description="This closes the refund, so check with them first."
          label="How was it sent?"
          placeholder="GCash, reference 1234 567 890"
          submit="Close the refund"
          onClose={() => setSettling(false)}
          onSubmit={async (note) => {
            await adminSettleRefund(refund.id, note);
            toast("Refund closed.");
            refresh();
            onDone();
          }}
        />
      ) : null}
    </>
  );
}
