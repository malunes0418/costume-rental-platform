import { configureCartReservation, type ReservationWithItems } from "./account";
import { getCostume } from "./costumes";
import {
  inferFulfillmentWindowSlot,
  resolveDeliveryBookingMethods,
  type FulfillmentWindowSlot,
  type ReservationFulfillmentSelectionInput
} from "./fulfillment";
import { toIsoDay, type IsoDay } from "./wearDate";

export type HandoffTimes = { bring: FulfillmentWindowSlot; collect: FulfillmentWindowSlot };

export type CartChange = Partial<HandoffTimes> & {
  startDate?: IsoDay;
  endDate?: IsoDay;
  savedLocationId?: number;
};

export function handoffTimes(reservation: ReservationWithItems): HandoffTimes {
  const plan = reservation.fulfillment;
  return {
    bring:
      inferFulfillmentWindowSlot(
        plan?.delivery_window_start ?? plan?.pickup_window_start,
        plan?.delivery_window_end ?? plan?.pickup_window_end
      ) ?? "MORNING",
    collect: inferFulfillmentWindowSlot(plan?.return_window_start, plan?.return_window_end) ?? "AFTERNOON"
  };
}

/** Saves one change to a look in the cart and keeps everything else as it was. */
export async function changeCartItem(reservation: ReservationWithItems, change: CartChange) {
  const startDate = change.startDate ?? toIsoDay(reservation.start_date);
  const endDate = change.endDate ?? toIsoDay(reservation.end_date);
  if (!startDate || !endDate) throw new Error("Pick the day you'll wear it first.");

  const plan = reservation.fulfillment;
  const costumeId = reservation.items?.[0]?.costume_id;
  if (!plan && !costumeId) throw new Error("This costume is no longer listed.");
  const methods = plan ?? resolveDeliveryBookingMethods((await getCostume(costumeId!)).effective_fulfillment);

  const times = handoffTimes(reservation);
  const bring = change.bring ?? times.bring;
  const collect = change.collect ?? times.collect;
  const locationId =
    change.savedLocationId ?? Number(plan?.outbound_location_id ?? plan?.return_location_id ?? 0);
  const location = locationId ? { saved_location_id: locationId } : null;

  const fulfillment: ReservationFulfillmentSelectionInput = {
    outbound_method: methods.outbound_method,
    return_method: methods.return_method,
    return_window_slot: collect
  };
  if (methods.outbound_method === "DELIVERY") {
    fulfillment.outbound_location = location;
    fulfillment.delivery_window_slot = bring;
  } else {
    fulfillment.pickup_window_slot = bring;
  }
  if (methods.return_method === "DELIVERY") fulfillment.return_location = location;

  return configureCartReservation(reservation.id, { startDate, endDate, fulfillment });
}
