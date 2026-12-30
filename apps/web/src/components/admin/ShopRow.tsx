"use client";

import { useState } from "react";
import { toast } from "sonner";

import { TeamRow } from "@/components/admin/TeamRow";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { NoteDialog } from "@/components/snap/NoteDialog";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { adminApproveShop, adminTurnDownShop, type AdminShop } from "@/lib/admin";
import { resolveApiAsset } from "@/lib/assets";
import type { Label } from "@/lib/bookingStatus";
import { useTeam } from "@/lib/TeamContext";
import type { VendorStatus } from "@/lib/vendor";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

const LABELS: Record<VendorStatus, Label> = {
  NONE: { label: "Not a shop", tone: "quiet" },
  PENDING: { label: "Waiting", tone: "act" },
  APPROVED: { label: "Open", tone: "good" },
  REJECTED: { label: "Turned down", tone: "quiet" }
};

export function ShopRow({ shop, showStatus = false, onDone }: { shop: AdminShop; showStatus?: boolean; onDone: () => void }) {
  const { run, refresh } = useTeam();
  const [busy, setBusy] = useState(false);
  const [turningDown, setTurningDown] = useState(false);
  const name = shop.business_name || shop.User?.name || `Shop ${shop.user_id}`;
  const waiting = shop.status === "PENDING";

  async function approve() {
    setBusy(true);
    if (await run(() => adminApproveShop(shop.user_id), `${name} can open.`)) onDone();
    setBusy(false);
  }

  return (
    <>
      <TeamRow
        data-testid={waiting ? "admin-vendor-row" : undefined}
        data-email={shop.User?.email ?? ""}
        picture={<MessageAvatar name={name} size="lg" />}
        title={name}
        href={shop.status === "APPROVED" ? `/vendors/${shop.user_id}` : undefined}
        label={showStatus ? LABELS[shop.status] : undefined}
        actions={
          waiting ? (
            <>
              <ConfirmButton
                variant="ink"
                disabled={busy}
                data-testid="admin-vendor-approve"
                title={`Approve ${name}?`}
                description="They can list costumes and take bookings right away. We'll let them know."
                confirmLabel="Approve"
                onConfirm={() => void approve()}
              >
                Approve
              </ConfirmButton>
              <Button variant="secondary" disabled={busy} onClick={() => setTurningDown(true)}>
                Turn down
              </Button>
            </>
          ) : null
        }
      >
        {shop.bio ? <p className="m-0 max-w-[60ch]">{shop.bio}</p> : null}
        <p className="m-0 text-muted-foreground">
          {[shop.User?.name, shop.User?.email].filter(Boolean).join(", ")}
          {shop.created_at ? `. ${waiting ? "Sent" : "Joined"} ${wordyDay(manilaDayOf(shop.created_at))}. ` : ". "}
          {shop.id_document_url ? (
            <a href={resolveApiAsset(shop.id_document_url)} target="_blank" rel="noreferrer" className="whitespace-nowrap font-bold text-ink">
              See the ID
            </a>
          ) : waiting ? (
            <span className="font-bold text-danger">No ID attached</span>
          ) : null}
        </p>
        {shop.status === "REJECTED" && shop.review_note ? <p className="m-0">We said: {shop.review_note}</p> : null}
      </TeamRow>
      {turningDown ? (
        <NoteDialog
          title={`Turn down ${name}?`}
          description="They'll see what you write, and they can change their application and send it again."
          label="What should they fix?"
          placeholder="The ID photo is too blurry to read"
          submit="Turn them down"
          destructive
          onClose={() => setTurningDown(false)}
          onSubmit={async (note) => {
            await adminTurnDownShop(shop.user_id, note);
            toast(`We told ${name} what to fix.`);
            refresh();
            onDone();
          }}
        />
      ) : null}
    </>
  );
}
