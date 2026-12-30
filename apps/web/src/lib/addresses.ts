import type { LocationSnapshot, SavedLocation, SavedLocationInput } from "./fulfillment";

export function blankAddress(extra: Partial<SavedLocationInput> = {}): SavedLocationInput {
  return {
    label: "Home",
    contact_name: "",
    phone_number: "",
    address_line_1: "",
    address_line_2: "",
    barangay: "",
    city: "",
    province: "",
    postal_code: "",
    country: "Philippines",
    area: "",
    notes: "",
    is_default: false,
    latitude: null,
    longitude: null,
    geocode_failed: false,
    ...extra
  };
}

export function isAddressComplete(address: SavedLocationInput) {
  return [address.label, address.contact_name, address.phone_number, address.address_line_1, address.city].every(
    (value) => value.trim()
  );
}

export function addressLine(address: SavedLocation | LocationSnapshot | SavedLocationInput) {
  return [address.address_line_1, address.address_line_2, address.barangay, address.city, address.province]
    .filter(Boolean)
    .join(", ");
}

/** "Home, Quezon City" */
export function shortAddress(address: SavedLocation | LocationSnapshot | null | undefined) {
  if (!address) return null;
  return [address.label, address.city].filter(Boolean).join(", ") || addressLine(address);
}
