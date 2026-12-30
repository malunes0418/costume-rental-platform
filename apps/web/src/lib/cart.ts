import { isCartReservationDraft, type Payment, type ReservationWithItems } from "@/lib/account";
import { shopName } from "@/lib/shop";
import { tripFromRange } from "@/lib/wearDate";

export type CartMissing = "dates" | "delivery";

/** Everything in one shop is paid together, so the cart is a list of shops. */
export type ShopCart = { shopId: number; shop: string; items: ReservationWithItems[] };

export type ShopBill = {
  rental: number;
  courier: number;
  deposit: number;
  total: number;
  /** Looks that can be paid for now. */
  ready: ReservationWithItems[];
  /** Looks still missing a day or an address. */
  waiting: ReservationWithItems[];
};

export function missingFrom(reservation: ReservationWithItems): CartMissing[] {
  const missing: CartMissing[] = [];
  if (!reservation.start_date || !reservation.end_date) missing.push("dates");
  if (!reservation.fulfillment) missing.push("delivery");
  return missing;
}

function awaitsPayment(reservation: ReservationWithItems, payments: readonly Payment[]) {
  if (reservation.status !== "PENDING_PAYMENT") return false;
  // A receipt that is being checked is done as far as the renter goes. An unfinished PayMongo page is not.
  return !payments.some(
    (payment) =>
      payment.status !== "REJECTED" &&
      !(payment.status === "PENDING" && payment.provider === "PAYMONGO") &&
      payment.reservation_ids?.some((id) => Number(id) === reservation.id)
  );
}

export function vendorIdForReservation(reservation: ReservationWithItems) {
  const costume = reservation.items?.[0]?.Costume;
  return Number(costume?.owner?.id || costume?.owner_id || 0);
}

export function vendorNameForReservation(reservation: ReservationWithItems) {
  return shopName(reservation.items?.[0]?.Costume);
}

export function shopCarts(
  reservations: readonly ReservationWithItems[],
  payments: readonly Payment[] = []
): ShopCart[] {
  const shops = new Map<number, ShopCart>();
  for (const reservation of reservations) {
    if (reservation.status !== "CART" && !awaitsPayment(reservation, payments)) continue;
    const shopId = vendorIdForReservation(reservation);
    const cart = shops.get(shopId) ?? { shopId, shop: vendorNameForReservation(reservation), items: [] };
    cart.items.push(reservation);
    shops.set(shopId, cart);
  }
  return [...shops.values()];
}

/** A look still missing its day is listed as waiting, never priced at zero. */
export function shopBill(items: readonly ReservationWithItems[]): ShopBill {
  const ready = items.filter((item) => item.status !== "CART" || !isCartReservationDraft(item));
  const bill: ShopBill = {
    rental: 0,
    courier: 0,
    deposit: 0,
    total: 0,
    ready,
    waiting: items.filter((item) => !ready.includes(item))
  };
  for (const item of ready) {
    const courier = Number(item.fulfillment?.outbound_fee ?? 0) + Number(item.fulfillment?.return_fee ?? 0);
    bill.courier += courier;
    bill.rental += Number(item.total_price) - courier;
    bill.deposit += Number(item.deposit_amount ?? 0);
  }
  bill.total = bill.rental + bill.courier + bill.deposit;
  return bill;
}

export function rentalDays(reservation: ReservationWithItems) {
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  if (!trip) return 0;
  return Math.round((Date.parse(trip.sendBack) - Date.parse(trip.arrives)) / 86_400_000) + 1;
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

export function countWord(count: number, one: string, many: string) {
  return `${WORDS[count] ?? count} ${count === 1 ? one : many}`;
}
