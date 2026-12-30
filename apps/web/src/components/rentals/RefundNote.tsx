"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { resolveApiAsset } from "@/lib/assets";
import { refundSentence } from "@/lib/bookingStatus";
import { confirmRefundArrived, reportRefundMissing, type Refund } from "@/lib/refunds";
import { cn } from "@/lib/utils";

/** Money going back to the renter. When a shop sends it, the renter says whether it came. */
export function RefundNote({ refund, shop, onChanged }: { refund: Refund; shop: string; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const asks = refund.method === "SHOP" && refund.status === "SENT";

  async function answer(send: (id: number) => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await send(refund.id);
      toast(done);
      onChanged();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("grid gap-3 rounded-2xl px-5 py-4", asks ? "bg-gold" : "bg-tile")}>
      <p className="m-0 font-semibold">
        {refundSentence(refund, shop, "RENTER")}{" "}
        {refund.proof_url ? (
          <a href={resolveApiAsset(refund.proof_url)} target="_blank" rel="noreferrer" className="font-bold underline">
            See their receipt
          </a>
        ) : null}
      </p>
      {asks ? (
        <div className="flex flex-wrap gap-2.5">
          <Button variant="ink" disabled={busy} onClick={() => answer(confirmRefundArrived, "Good. All settled.")}>
            Yes, it&apos;s here
          </Button>
          <Button variant="paper" disabled={busy} onClick={() => answer(reportRefundMissing, "We'll look into it.")}>
            Not yet
          </Button>
        </div>
      ) : null}
    </div>
  );
}
