"use client";

import { useRef, useState } from "react";

import { SavedLocationFields } from "@/components/SavedLocationFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createSavedLocation } from "@/lib/account";
import { addressLine, blankAddress, isAddressComplete } from "@/lib/addresses";
import type { SavedLocation } from "@/lib/fulfillment";
import { cn } from "@/lib/utils";

type AddressDialogProps = {
  addresses: SavedLocation[];
  selectedId: number | null;
  /** Saves the address onto everything from this shop. */
  onPick: (addressId: number) => Promise<void>;
  onClose: () => void;
};

export function AddressDialog({ addresses, selectedId, onPick, onClose }: AddressDialogProps) {
  const [adding, setAdding] = useState(addresses.length === 0);
  const [chosen, setChosen] = useState<number | null>(selectedId ?? addresses[0]?.id ?? null);
  const [draft, setDraft] = useState(() => blankAddress({ is_default: addresses.length === 0 }));
  // Already saved, if only putting it on the costumes failed. A second try must not save it twice.
  const saved = useRef<{ draft: typeof draft; id: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      let id = chosen;
      if (adding) {
        if (!isAddressComplete(draft)) throw new Error("Fill in the name, phone number, street and city.");
        if (saved.current?.draft !== draft) saved.current = { draft, id: (await createSavedLocation(draft)).id };
        id = saved.current.id;
      }
      if (!id) throw new Error("Pick an address first.");
      await onPick(id);
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className={adding ? "max-w-2xl" : undefined}>
        <DialogHeader>
          <DialogTitle>Where should it go?</DialogTitle>
          <DialogDescription>The courier collects it from the same place.</DialogDescription>
        </DialogHeader>
        {adding ? (
          <SavedLocationFields value={draft} onChange={setDraft} showDefaultToggle={addresses.length > 0} />
        ) : (
          <div role="radiogroup" aria-label="Your addresses" className="grid gap-2">
            {addresses.map((address) => (
              <button
                key={address.id}
                type="button"
                role="radio"
                aria-checked={chosen === address.id}
                onClick={() => setChosen(address.id)}
                className={cn(
                  "rounded-2xl border-0 px-5 py-3.5 text-left",
                  chosen === address.id ? "bg-gold" : "bg-tile hover:bg-tile-hover"
                )}
              >
                <strong className="block">{address.label}</strong>
                {addressLine(address)}
              </button>
            ))}
          </div>
        )}
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button size="lg" className="flex-1" disabled={busy} onClick={save}>
            {busy ? "Saving" : "Send it here"}
          </Button>
          {addresses.length > 0 ? (
            <Button size="lg" variant="secondary" disabled={busy} onClick={() => setAdding((now) => !now)}>
              {adding ? "Use a saved one" : "Add another"}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
