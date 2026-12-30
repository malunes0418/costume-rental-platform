"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ListingForm } from "@/components/shop/listing/ListingForm";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { useShop } from "@/lib/ShopContext";
import { deleteVendorCostume, unpublishVendorCostume, type VendorCostume } from "@/lib/vendor";

const LEADS: Record<VendorCostume["status"], string> = {
  ACTIVE: "It's on the rack, and renters can book it.",
  DRAFT: "Only you can see it for now.",
  FLAGGED: "SnapCos is checking this one. You can still change it, but only our team can put it back.",
  HIDDEN: "SnapCos took this one off the rack. You can still change it, but only our team can put it back."
};

export default function EditCostumePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { costumes, refresh } = useShop();
  const [busy, setBusy] = useState(false);
  const costume = costumes.find((row) => String(row.id) === id);

  if (!costume) {
    return (
      <Stage tone="ink" title="We can't find that costume" lead="It may have been removed.">
        <Link href="/vendor/inventory" className={buttonVariants({ size: "lg" })}>
          See your costumes
        </Link>
      </Stage>
    );
  }

  async function run(work: Promise<unknown>, done: string, leave = false) {
    setBusy(true);
    try {
      await work;
      toast(done);
      if (leave) router.push("/vendor/inventory");
      await refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stage tone="ink" title={costume.name} lead={LEADS[costume.status]} size={costume.name.length > 34 ? "medium" : "big"}>
        {costume.status === "ACTIVE" ? (
          <>
            <Link href={`/costumes/${costume.id}`} className={buttonVariants()}>
              See it as a renter
            </Link>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => run(unpublishVendorCostume(costume.id), "It's off the rack. Bookings already made still go ahead.")}
            >
              Take it off the rack
            </Button>
          </>
        ) : null}
        <ConfirmButton
          variant="link"
          disabled={busy}
          title={`Remove ${costume.name}?`}
          description="It leaves your list for good. Bookings already made still go ahead."
          confirmLabel="Remove it"
          onConfirm={() => void run(deleteVendorCostume(costume.id), "Removed.", true)}
        >
          Remove it
        </ConfirmButton>
      </Stage>
      <main>
        <ListingForm key={`${costume.id}-${costume.status}`} costume={costume} />
      </main>
    </>
  );
}
