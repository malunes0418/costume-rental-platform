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
