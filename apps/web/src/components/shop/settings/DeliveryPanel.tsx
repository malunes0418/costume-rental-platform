"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { SavedLocationFields } from "@/components/SavedLocationFields";
import { Choices } from "@/components/snap/Choices";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { blankAddress } from "@/lib/addresses";
import {
  LALAMOVE_SERVICE_TYPE_LABELS,
  LALAMOVE_SERVICE_TYPES,
  type DeliveryProvider,
  type LalamoveServiceType,
  type VendorFulfillmentSettings
} from "@/lib/fulfillment";
import { getVendorFulfillmentSettings, updateVendorFulfillmentSettings } from "@/lib/vendor";

const PROVIDERS: { value: DeliveryProvider; label: string }[] = [
  { value: "MANUAL", label: "I book my own courier" },
  { value: "LALAMOVE", label: "Lalamove, through SnapCos" }
];

const VEHICLES = LALAMOVE_SERVICE_TYPES.map((value) => ({ value, label: LALAMOVE_SERVICE_TYPE_LABELS[value] }));

function DeliveryForm({ settings }: { settings: VendorFulfillmentSettings | null }) {
  const place = settings?.primary_location;
  const [address, setAddress] = useState(() =>
    blankAddress({
      label: place?.label || "Shop",
      address_line_1: place?.address_line_1 ?? "",
      barangay: place?.barangay ?? "",
      area: place?.area ?? "",
      city: place?.city ?? "",
      province: place?.province ?? "",
      notes: place?.notes ?? "",
      latitude: place?.latitude ?? null,
      longitude: place?.longitude ?? null
    })
  );
  const [there, setThere] = useState(String(settings?.outbound_delivery_fee ?? 0));
  const [back, setBack] = useState(String(settings?.return_delivery_fee ?? 0));
  const [areas, setAreas] = useState(() =>
    (settings?.service_areas ?? [])
      .map((area) => area.label || area.area || area.city || area.province || "")
      .filter(Boolean)
      .join("\n")
  );
  const [provider, setProvider] = useState<DeliveryProvider>(settings?.delivery_provider ?? "MANUAL");
  const [vehicle, setVehicle] = useState<LalamoveServiceType>(settings?.lalamove_service_type ?? "MOTORCYCLE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = address.address_line_1.trim() && address.city.trim();

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const list = areas
      .split("\n")
      .map((label) => label.trim())
      .filter(Boolean)
      .map((label) => ({ label }));
    try {
      const saved = await updateVendorFulfillmentSettings({
        primary_location: {
          label: address.label.trim() || "Shop",
          address_line_1: address.address_line_1.trim(),
          barangay: address.barangay?.trim() || null,
          area: address.area?.trim() || null,
          city: address.city.trim(),
          province: address.province?.trim() || null,
          notes: address.notes?.trim() || null,
          latitude: address.latitude,
          longitude: address.longitude
        },
        // The site only does deliveries for now.
        outbound_mode: "DELIVERY",
        return_mode: "DELIVERY",
        outbound_pickup_fee: 0,
        return_pickup_fee: 0,
        outbound_delivery_fee: there || 0,
        return_delivery_fee: back || 0,
        service_areas: list.length ? list : null,
        delivery_provider: provider,
        lalamove_service_type: provider === "LALAMOVE" ? vehicle : null
      });
      if (provider === "LALAMOVE" && saved.primary_location?.latitude == null) {
        toast("Saved. Lalamove can't find that address, so renters pay your own prices until it can.");
      } else {
        toast("Saved.");
      }
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid max-w-3xl grid-cols-1 gap-9">
      <section>
        <h2 className="m-0 mb-4 text-[32px]">Where your costumes live</h2>
        <SavedLocationFields value={address} onChange={setAddress} showDefaultToggle={false} placeOnly />
      </section>
      <section className="grid gap-4">
        <h2 className="m-0 text-[32px]">Getting it there and back</h2>
        <Choices label="Who carries it?" options={PROVIDERS} value={provider} onChange={setProvider} />
        {provider === "LALAMOVE" ? (
          <Choices label="What fits it?" options={VEHICLES} value={vehicle} onChange={setVehicle} />
        ) : null}
        <p className="m-0">
          {provider === "LALAMOVE"
            ? "Renters pay Lalamove's own price. If Lalamove can't give one, they pay these."
            : "Renters pay these on top of the rental. Put 0 if it's free."}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="To the renter, in pesos" htmlFor="fee-there">
            <Input id="fee-there" type="number" inputMode="decimal" min={0} step="0.01" value={there} onChange={(event) => setThere(event.target.value)} />
          </Field>
          <Field label="Back to you, in pesos" htmlFor="fee-back">
            <Input id="fee-back" type="number" inputMode="decimal" min={0} step="0.01" value={back} onChange={(event) => setBack(event.target.value)} />
          </Field>
        </div>
        <Field
          label="Where do you deliver?"
          htmlFor="areas"
          hint="One place on each line. You can still say yes to anywhere else and ask for an extra fee."
        >
          <Textarea id="areas" rows={4} value={areas} placeholder={"Quezon City\nMakati\nPasig"} onChange={(event) => setAreas(event.target.value)} />
        </Field>
      </section>
      {error ? (
        <p role="alert" className="m-0 font-bold text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={busy || !ready} className="justify-self-start">
        {busy ? "Saving" : "Save delivery"}
      </Button>
    </form>
  );
}

export function ShopDeliveryPanel() {
  const [settings, setSettings] = useState<VendorFulfillmentSettings | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getVendorFulfillmentSettings()
      .then((result) => {
        if (!cancelled) setSettings(result);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (failed) {
    return (
      <LoadFailure
        message="We couldn't load your delivery settings."
        onRetry={() => {
          setFailed(false);
          setAttempt((count) => count + 1);
        }}
      />
    );
  }
  if (settings === undefined) return <div aria-busy="true" className="h-72 animate-pulse rounded-3xl bg-tile" />;
  return <DeliveryForm settings={settings} />;
}
