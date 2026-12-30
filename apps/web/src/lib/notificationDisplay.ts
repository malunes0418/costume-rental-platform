import { manilaToday, snapTime } from "./wearDate";

export function relativeNotificationTime(iso?: string): string {
  if (!iso) return "";

  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  return snapTime(iso, manilaToday()) ?? "";
}

/** Types that are always about someone renting from your shop. */
const SHOP_TYPES = new Set([
  "PAYMENT_PROOF_UPLOADED",
  "SURCHARGE_PAYMENT_PROOF_UPLOADED",
  "SURCHARGE_PAYMENT_APPROVED",
  "RESERVATION_CHECKED_OUT",
  "RESERVATION_VENDOR_REVIEW",
  "REFUND_TO_SEND"
]);

/** Where a notification takes you, or null when there is nothing to open. */
export function notificationHref(type: string, isShop: boolean): string | null {
  const shopSide = isShop && SHOP_TYPES.has(type);
  if (/VENDOR_APPLICATION|VENDOR_APPROVED|VENDOR_REJECTED/.test(type)) return isShop ? "/vendor" : "/vendor/apply";
  if (/MESSAGE/.test(type) && !/DISPUTE/.test(type)) return isShop ? "/vendor/messages" : "/messages";
  if (/RESERVATION|PAYMENT|REFUND|SURCHARGE|DISPUTE|RETURN/.test(type)) {
    return shopSide ? "/vendor/reservations" : "/reservations";
  }
  return null;
}
