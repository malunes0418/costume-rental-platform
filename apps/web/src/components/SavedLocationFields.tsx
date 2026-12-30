"use client";

import { useId, useState } from "react";

import {
  AddressAutocompleteInput,
  type ResolvedAddressFields
} from "@/components/AddressAutocompleteInput";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { SavedLocationInput } from "@/lib/fulfillment";

type EntryMode = "search" | "manual";

function hasResolvedCoords(value: SavedLocationInput) {
  return (
    value.latitude != null &&
    value.longitude != null &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude)
  );
}

export function SavedLocationFields({
  value,
  onChange,
  showDefaultToggle = true,
  placeOnly = false,
  layout = "double"
}: {
  value: SavedLocationInput;
  onChange: (value: SavedLocationInput) => void;
  showDefaultToggle?: boolean;
  /** Only where it is, without who to ask for. */
  placeOnly?: boolean;
  layout?: "single" | "double";
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const [entryMode, setEntryMode] = useState<EntryMode>(() =>
    apiKey && !value.address_line_1?.trim() ? "search" : "manual"
  );
  const [locationConfirmed, setLocationConfirmed] = useState(() => hasResolvedCoords(value));

  const id = useId();
  const showAddressFields = entryMode === "manual" || locationConfirmed || Boolean(value.address_line_1?.trim());

  function update<K extends keyof SavedLocationInput>(key: K, nextValue: SavedLocationInput[K]) {
    const next = { ...value, [key]: nextValue };
    if ((key === "address_line_1" || key === "city") && locationConfirmed) {
      next.latitude = null;
      next.longitude = null;
      next.geocode_failed = false;
      setLocationConfirmed(false);
    }
    onChange(next);
  }

  function handleResolved(fields: ResolvedAddressFields) {
    setLocationConfirmed(true);
    onChange({
      ...value,
      address_line_1: fields.address_line_1,
      address_line_2: value.address_line_2 || fields.address_line_2 || "",
      barangay: fields.barangay || "",
      city: fields.city,
      province: fields.province || "",
      postal_code: fields.postal_code || "",
      country: fields.country || "Philippines",
      area: fields.area || value.area || "",
      latitude: fields.latitude,
      longitude: fields.longitude,
      geocode_failed: false
    });
  }

  function switchToManual() {
    setEntryMode("manual");
    setLocationConfirmed(false);
    onChange({
      ...value,
      latitude: null,
      longitude: null,
      geocode_failed: false
    });
  }

  function switchToSearch() {
    setEntryMode("search");
    setLocationConfirmed(false);
  }

  const text = (
    key: "label" | "contact_name" | "phone_number" | "address_line_1" | "address_line_2" | "barangay" | "city" | "province" | "postal_code",
    label: string,
    options: { placeholder?: string; autoComplete?: string; type?: string; wide?: boolean } = {}
  ) => (
    <Field label={label} htmlFor={`${id}-${key}`} className={options.wide ? "sm:col-span-full" : undefined}>
      <Input
        id={`${id}-${key}`}
        type={options.type}
        value={value[key] ?? ""}
        onChange={(event) => update(key, event.target.value)}
        placeholder={options.placeholder}
        autoComplete={options.autoComplete}
      />
    </Field>
  );

  return (
    <div className={layout === "single" ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
      {placeOnly ? null : (
        <>
          {text("label", "Call it", { placeholder: "Home, work, the hotel" })}
          {text("contact_name", "Who gets the box?", { autoComplete: "name" })}
          {text("phone_number", "Phone number", { type: "tel", autoComplete: "tel", placeholder: "0917 123 4567", wide: true })}
        </>
      )}

      {apiKey ? (
        <div className="sm:col-span-full">
          {entryMode === "search" ? <AddressAutocompleteInput onResolved={handleResolved} /> : null}
          {locationConfirmed ? (
            <p role="status" className="m-0 mt-2 font-semibold">
              {placeOnly ? "Found it." : "Found it. Add your unit or floor below."}
            </p>
          ) : null}
          <button
            type="button"
            onClick={entryMode === "search" ? switchToManual : switchToSearch}
            className="text-link border-0 bg-transparent p-0"
          >
            {entryMode === "search" ? "Type it in myself" : "Search for it"}
          </button>
        </div>
      ) : null}

      {showAddressFields ? (
        <>
          {text("address_line_1", "Street", {
            placeholder: "House number and street",
            autoComplete: "address-line1",
            wide: true
          })}
          {placeOnly
            ? null
            : text("address_line_2", "Unit or floor", { placeholder: "If there is one", autoComplete: "address-line2" })}
          {text("barangay", "Barangay")}
          {text("city", "City", { autoComplete: "address-level2" })}
          {text("province", "Province", { autoComplete: "address-level1" })}
          {placeOnly ? null : text("postal_code", "Postal code", { autoComplete: "postal-code" })}
        </>
      ) : null}

      <Field
        label="Anything the courier should know?"
        htmlFor={`${id}-notes`}
        className="sm:col-span-full"
      >
        <Textarea
          id={`${id}-notes`}
          rows={2}
          value={value.notes || ""}
          onChange={(event) => update("notes", event.target.value)}
          placeholder="Gate code, landmark, who to look for"
        />
      </Field>

      {showDefaultToggle ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold sm:col-span-full">
          <input
            type="checkbox"
            checked={Boolean(value.is_default)}
            onChange={(event) => update("is_default", event.target.checked)}
            className="size-[22px] accent-ink"
          />
          Use this one first
        </label>
      ) : null}
    </div>
  );
}
