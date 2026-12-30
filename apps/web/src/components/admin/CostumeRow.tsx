"use client";

import { useState } from "react";
import { toast } from "sonner";

import { TeamRow } from "@/components/admin/TeamRow";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { StatusPill } from "@/components/snap/StatusPill";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { adminSetCostumeStatus, type AdminCostume } from "@/lib/admin";
import type { Label } from "@/lib/bookingStatus";
import { displayCategory } from "@/lib/categories";
import { formatPeso } from "@/lib/money";
import { mainPhoto, sortedPhotos } from "@/lib/photo";
import { getCostumePricingSummary } from "@/lib/pricing";
import { useTeam } from "@/lib/TeamContext";
import type { ListingStatus } from "@/lib/vendor";

const LABELS: Record<ListingStatus, Label> = {
  ACTIVE: { label: "On the rack", tone: "good" },
  DRAFT: { label: "Not listed", tone: "quiet" },
  FLAGGED: { label: "Being checked", tone: "act" },
  HIDDEN: { label: "Taken down", tone: "bad" }
};

export const COSTUME_MOVES: Record<Exclude<ListingStatus, "DRAFT">, { label: string; done: string }> = {
  ACTIVE: { label: "Put it on the rack", done: "is on the rack." },
  FLAGGED: { label: "Pull it for a check", done: "is off the rack while we check it." },
  HIDDEN: { label: "Take it down", done: "is taken down." }
};
const MOVE_KEYS = Object.keys(COSTUME_MOVES) as (keyof typeof COSTUME_MOVES)[];

function priceOf(costume: AdminCostume) {
  const { amount, label } = getCostumePricingSummary(costume);
  return `${formatPeso(amount)} ${label.replace("package / ", "for ")}`;
}

/** Everything about one costume, and the three things the team can do with it. */
export function CostumeDialog({ costume, onDone, onClose }: { costume: AdminCostume; onDone: () => void; onClose: () => void }) {
  const { refresh } = useTeam();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = LABELS[costume.status];

  async function move(status: keyof typeof COSTUME_MOVES) {
    setBusy(true);
    setError(null);
    try {
      await adminSetCostumeStatus(costume.id, status, reason.trim() || undefined);
      toast(`${costume.name} ${COSTUME_MOVES[status].done}`);
      refresh();
      onDone();
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  const facts = [
    ["Kind", displayCategory(costume)],
    ["From", costume.theme],
    ["Size", [costume.size, costume.gender].filter(Boolean).join(", ")],
    ["Price", priceOf(costume)],
    ["Deposit", Number(costume.deposit_amount) ? formatPeso(Number(costume.deposit_amount)) : "None"],
    ["How many", String(costume.stock)]
  ].filter(([, value]) => value);

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{costume.name}</DialogTitle>
          <DialogDescription>From {costume.vendor?.business_name || costume.vendor?.name || "a shop"}</DialogDescription>
        </DialogHeader>
        <StatusPill tone={label.tone}>{label.label}</StatusPill>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {(sortedPhotos(costume).length ? sortedPhotos(costume) : [null]).map((photo, index) => (
            <CostumePhoto key={index} photo={photo} alt={`Photo ${index + 1} of ${costume.name}`} />
          ))}
        </div>
        {costume.description ? <p className="m-0 whitespace-pre-line">{costume.description}</p> : null}
        <dl className="m-0 grid gap-1">
          {facts.map(([name, value]) => (
            <div key={name} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <dt className="font-bold">{name}</dt>
              <dd className="m-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Field label="Why?" htmlFor="costume-reason" hint="Kept in the audit list, for the team.">
          <Input id="costume-reason" value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
        </Field>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          {MOVE_KEYS.filter((status) => status !== costume.status).map((status) => (
            <Button key={status} variant={status === "ACTIVE" ? "ink" : "secondary"} disabled={busy} onClick={() => move(status)}>
              {COSTUME_MOVES[status].label}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

type CostumeRowProps = {
  costume: AdminCostume;
  onDone: () => void;
  picked?: boolean;
  onPick?: (picked: boolean) => void;
};

export function CostumeRow({ costume, onDone, picked = false, onPick }: CostumeRowProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TeamRow
        picture={
          <span className="flex items-center gap-4">
            {onPick ? (
              <Checkbox checked={picked} onCheckedChange={(value) => onPick(value === true)} aria-label={`Pick ${costume.name}`} />
            ) : null}
            <span className="block w-[84px]">
              <CostumePhoto photo={mainPhoto(costume)} alt="" />
            </span>
          </span>
        }
        title={costume.name}
        onOpen={() => setOpen(true)}
        label={LABELS[costume.status]}
        actions={
          <Button variant={costume.status === "FLAGGED" ? "ink" : "secondary"} onClick={() => setOpen(true)}>
            {costume.status === "FLAGGED" ? "Check it" : "Open"}
          </Button>
        }
      >
        <p className="m-0">From {costume.vendor?.business_name || costume.vendor?.name || "a shop"}</p>
        <p className="m-0 text-muted-foreground">
          {priceOf(costume)}
          {costume.is_active === false ? ". Removed by the shop." : ""}
        </p>
      </TeamRow>
      {open ? <CostumeDialog costume={costume} onDone={onDone} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
