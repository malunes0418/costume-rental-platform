import { formatReservationDate } from "./reservationDisplay";
import type { ReservationStatus } from "./reservationStatus";

export function isReservationChatAvailable(status: ReservationStatus | string) {
  return status !== "CART";
}

export function reservationCostumeName(reservation: {
  id: number;
  items?: Array<{ Costume?: { name?: string | null } | null }> | null;
}) {
  return reservation.items?.[0]?.Costume?.name?.trim() || `Reservation #${reservation.id}`;
}

export function renterCounterpartName(reservation: {
  items?: Array<{
    Costume?: {
      owner?: {
        name?: string | null;
        VendorProfile?: { business_name?: string | null } | null;
      } | null;
    } | null;
  }> | null;
}) {
  const owner = reservation.items?.[0]?.Costume?.owner;
  const business = owner?.VendorProfile?.business_name?.trim();
  if (business) return business;
  const name = owner?.name?.trim();
  if (name) return name;
  return "Vendor";
}

export function vendorCounterpartName(reservation: { User?: { name?: string | null } | null }) {
  return reservation.User?.name?.trim() || "Renter";
}

export function reservationDateRangeLabel(start?: string | null, end?: string | null) {
  if (!start || !end) return "Dates pending";
  return `${formatReservationDate(start)} – ${formatReservationDate(end)}`;
}

export type ReservationPickerCostume = {
  id: number;
  name: string;
  image: string | null;
  ownerId: number;
};

type ReservationPickerItemInput = {
  costume_id?: number;
  Costume?: {
    id?: number;
    name?: string | null;
    owner_id?: number | null;
    owner?: { id?: number } | null;
    CostumeImages?: Array<{ image_url?: string | null; is_primary?: boolean }> | null;
  } | null;
};

function asPositiveInt(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function costumePrimaryImage(
  images: Array<{ image_url?: string | null; is_primary?: boolean }> | null | undefined
): string | null {
  if (!images?.length) return null;
  const primary = images.find((img) => img.is_primary)?.image_url || images[0]?.image_url;
  const trimmed = primary?.trim();
  return trimmed || null;
}

export function collectReservationPickerCostumes(
  items: ReservationPickerItemInput[] | null | undefined,
  ownerFilter?: number | null
): ReservationPickerCostume[] {
  const ownerWanted = asPositiveInt(ownerFilter);
  const seen = new Set<number>();
  const result: ReservationPickerCostume[] = [];

  for (const item of items ?? []) {
    const costume = item.Costume;
    if (!costume) continue;

    const id = asPositiveInt(costume.id) ?? asPositiveInt(item.costume_id);
    if (id == null || seen.has(id)) continue;

    const itemOwner = asPositiveInt(costume.owner?.id) ?? asPositiveInt(costume.owner_id);
    if (ownerWanted != null) {
      if (itemOwner != null && itemOwner !== ownerWanted) continue;
    } else if (itemOwner == null) {
      continue;
    }

    const ownerId = itemOwner ?? ownerWanted;
    if (ownerId == null) continue;

    seen.add(id);
    result.push({
      id,
      name: costume.name?.trim() || `Costume #${id}`,
      image: costumePrimaryImage(costume.CostumeImages),
      ownerId
    });
  }

  return result;
}
