"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SavedLocationFields } from "@/components/SavedLocationFields";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Choices } from "@/components/snap/Choices";
import { StatusPill } from "@/components/snap/StatusPill";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  createSavedLocation,
  deleteSavedLocation,
  getFulfillmentPreferences,
  listSavedLocations,
  updateFulfillmentPreferences,
  updateSavedLocation
} from "@/lib/account";
import { addressLine, blankAddress, isAddressComplete } from "@/lib/addresses";
import type {
  FulfillmentPreferences,
  FulfillmentWindowSlot,
  SavedLocation,
  SavedLocationInput
} from "@/lib/fulfillment";
import { sayPageIsStale } from "@/lib/stalePage";

const TIMES: readonly { value: FulfillmentWindowSlot; label: string }[] = [
  { value: "MORNING", label: "9am to noon" },
  { value: "AFTERNOON", label: "1pm to 4pm" },
  { value: "EVENING", label: "5pm to 8pm" }
];

type Loaded = { addresses: SavedLocation[]; preferences: FulfillmentPreferences };

async function loadDelivery(): Promise<Loaded> {
  const [addresses, preferences] = await Promise.all([listSavedLocations(), getFulfillmentPreferences()]);
  return { addresses, preferences };
}

function toDraft(address: SavedLocation): SavedLocationInput {
  return blankAddress({
    label: address.label,
    contact_name: address.contact_name,
    phone_number: address.phone_number,
    address_line_1: address.address_line_1,
    address_line_2: address.address_line_2 ?? "",
    barangay: address.barangay ?? "",
    city: address.city,
    province: address.province ?? "",
    postal_code: address.postal_code ?? "",
    country: address.country ?? "Philippines",
    area: address.area ?? "",
    notes: address.notes ?? "",
    is_default: address.is_default,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
    geocode_failed: address.geocode_failed ?? false
  });
}

type AddressFormProps = {
  address: SavedLocation | null;
  first: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

function AddressForm({ address, first, onClose, onSaved }: AddressFormProps) {
  const [draft, setDraft] = useState(() => (address ? toDraft(address) : blankAddress({ is_default: first })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!isAddressComplete(draft)) {
      setError("Fill in the name, phone number, street and city.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await (address ? updateSavedLocation(address.id, draft) : createSavedLocation(draft));
      await onSaved();
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{address ? "Change this address" : "Add an address"}</DialogTitle>
          <DialogDescription>The courier uses it to deliver and to collect.</DialogDescription>
        </DialogHeader>
        <SavedLocationFields value={draft} onChange={setDraft} showDefaultToggle={!first} />
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy} onClick={save}>
          {busy ? "Saving" : "Save address"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function DeliveryPanel() {
  const [data, setData] = useState<Loaded | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<SavedLocation | "new" | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadDelivery()
      .then((next) => {
        if (!cancelled) setData(next);
      })
      .catch(() => {
        if (!cancelled) setData((last) => (last && last !== "failed" ? last : "failed"));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (data === "failed") {
    return (
      <LoadFailure
        message="Check your connection and try again."
        onRetry={() => {
          setData(null);
          setAttempt((count) => count + 1);
        }}
      />
    );
  }
  if (!data) return <div aria-busy="true" className="h-56 animate-pulse rounded-3xl bg-tile" />;

  const { addresses, preferences } = data;
  const usualId =
    preferences.default_saved_location_id ?? addresses.find((address) => address.is_default)?.id ?? null;

  /** Never throws: it only runs once something is saved. */
  async function readAgain() {
    try {
      setData(await loadDelivery());
    } catch {
      sayPageIsStale(() => setAttempt((count) => count + 1));
    }
  }

  async function change(work: Promise<unknown>, done?: string) {
    try {
      await work;
    } catch (failure: unknown) {
      toast.error(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      return false;
    }
    if (done) toast(done);
    await readAgain();
    return true;
  }

  function changeTime(times: Pick<Partial<FulfillmentPreferences>, "default_delivery_window_slot" | "default_return_window_slot">) {
    setData({ addresses, preferences: { ...preferences, ...times } });
    void change(updateFulfillmentPreferences(times)).then((saved) => {
      if (!saved) setData({ addresses, preferences });
    });
  }

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="m-0 text-[30px]">Your addresses</h2>
        {addresses.length ? (
          <ul className="m-0 mt-3 list-none p-0">
            {addresses.map((address) => (
              <li
                key={address.id}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 border-b border-line py-4"
              >
                <div className="min-w-0 flex-1 basis-72">
                  <span className="flex flex-wrap items-center gap-2.5">
                    <strong>{address.label}</strong>
                    {address.id === usualId ? <StatusPill tone="good">Usual</StatusPill> : null}
                  </span>
                  <span className="block">{addressLine(address)}</span>
                  <span className="block text-muted-foreground">
                    {address.contact_name}, {address.phone_number}
                  </span>
                </div>
                <div className="flex gap-5">
                  <button type="button" className="text-link border-0 bg-transparent" onClick={() => setEditing(address)}>
                    Change
                  </button>
                  <ConfirmButton
                    className="text-link border-0 bg-transparent"
                    title={`Remove ${address.label}?`}
                    description="Rentals already going there won't change."
                    confirmLabel="Remove"
                    destructive
                    onConfirm={() => void change(deleteSavedLocation(address.id), "Address removed.")}
                  >
                    Remove
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 mt-2">Add one and it fills itself in when you rent.</p>
        )}
        <Button variant="ink" className="mt-5" onClick={() => setEditing("new")}>
          Add an address
        </Button>
      </section>

      <section>
        <h2 className="m-0 text-[30px]">Good times for a courier</h2>
        <p className="m-0 mt-1.5 text-muted-foreground">You can pick another time for any rental.</p>
        <div className="mt-4 grid gap-4">
          <Choices
            label="Drop off"
            options={TIMES}
            value={preferences.default_delivery_window_slot}
            onChange={(slot) => changeTime({ default_delivery_window_slot: slot })}
          />
          <Choices
            label="Collect"
            options={TIMES}
            value={preferences.default_return_window_slot}
            onChange={(slot) => changeTime({ default_return_window_slot: slot })}
          />
        </div>
      </section>

      {editing ? (
        <AddressForm
          address={editing === "new" ? null : editing}
          first={addresses.length === 0}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            toast("Address saved.");
            await readAgain();
          }}
        />
      ) : null}
    </div>
  );
}
