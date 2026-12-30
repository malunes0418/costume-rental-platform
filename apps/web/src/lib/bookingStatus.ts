import type { Payment, ReservationWithItems } from "./account";
import { isOpenDispute } from "./disputes";
import type { FulfillmentMethod } from "./fulfillment";
import { formatPeso } from "./money";
import type { DepositStatus, Refund } from "./refunds";
import type { PaymentStatus, ReservationStatus } from "./reservationStatus";
import { shopName } from "./shop";
import { chipDay, manilaToday, nearDay, tripFromRange, type IsoDay } from "./wearDate";
import type { Tone } from "@/components/snap/StatusPill";

export type Side = "RENTER" | "SHOP";
export type Label = { label: string; tone: Tone };

type StatusOptions = { outbound?: FulfillmentMethod | null; receiptSent?: boolean };

/** The same booking in a few plain words, as each side sees it. */
export function bookingLabel(
  status: ReservationStatus,
  side: Side = "RENTER",
  { outbound, receiptSent = false }: StatusOptions = {}
): Label {
  const renter = side === "RENTER";
  switch (status) {
    case "CART":
      return { label: "In the cart", tone: "quiet" };
    case "PENDING_PAYMENT":
      if (receiptSent) return { label: renter ? "Receipt sent" : "Check the receipt", tone: renter ? "wait" : "act" };
      return { label: renter ? "Pay for it" : "Not paid yet", tone: renter ? "act" : "quiet" };
    case "PENDING_VENDOR_REVIEW":
      return { label: renter ? "Waiting for a yes" : "Say yes or no", tone: renter ? "wait" : "act" };
    case "AWAITING_SURCHARGE_PAYMENT":
      return { label: renter ? "Extra to pay" : "Waiting for the extra", tone: renter ? "act" : "wait" };
    case "CONFIRMED":
      return { label: renter ? "It's yours" : "Pack it", tone: renter ? "good" : "act" };
    case "DELIVERY_SCHEDULED":
      return { label: outbound === "PICKUP" ? "Ready to collect" : "On the way", tone: "wait" };
    case "WITH_RENTER":
      return { label: renter ? "With you" : "With the renter", tone: "good" };
    case "RETURN_PENDING":
      return { label: "On the way back", tone: "wait" };
    case "RETURNED":
      return { label: renter ? "Returned" : "Back with you", tone: renter ? "quiet" : "act" };
    case "COMPLETED":
      return { label: "Finished", tone: "quiet" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "quiet" };
    case "REJECTED_BY_VENDOR":
      return { label: renter ? "The shop said no" : "You said no", tone: "bad" };
  }
}

export function paymentLabel(status: PaymentStatus): Label {
  if (status === "APPROVED") return { label: "Paid", tone: "good" };
  if (status === "REJECTED") return { label: "Not accepted", tone: "bad" };
  return { label: "Being checked", tone: "wait" };
}

export function depositSentence(status: DepositStatus | undefined, amount: number, holder: string, side: Side = "RENTER") {
  const money = formatPeso(amount);
  if (side === "SHOP") return shopDepositSentence(status, money, holder);
  switch (status) {
    case "HELD":
      return `${holder} is holding your ${money} deposit until the costume is back.`;
    case "RETURNING":
      return `Your ${money} deposit is on its way back.`;
    case "RETURNED":
      return `Your ${money} deposit went back to you.`;
    case "PARTLY_KEPT":
      return `The shop kept part of your ${money} deposit.`;
    case "KEPT":
      return `The shop kept your ${money} deposit.`;
    default:
      return null;
  }
}

function shopDepositSentence(status: DepositStatus | undefined, money: string, holder: string) {
  switch (status) {
    case "HELD":
      return `${holder === "You" ? "You're" : `${holder} is`} holding the ${money} deposit until the costume is back.`;
    case "RETURNING":
      return `The ${money} deposit is going back to the renter.`;
    case "RETURNED":
      return `The ${money} deposit went back to the renter.`;
    case "PARTLY_KEPT":
      return `You got part of the ${money} deposit.`;
    case "KEPT":
      return `You got the whole ${money} deposit.`;
    default:
      return null;
  }
}

export function refundSentence(refund: Refund, shop: string, side: Side) {
  const money = formatPeso(refund.amount);
  const what = refund.purpose === "DEPOSIT" ? `${money} deposit` : money;
  if (side === "RENTER") {
    if (refund.method === "PAYMONGO") {
      if (refund.status === "SUCCEEDED") return `Your ${what} went back to how you paid.`;
      if (refund.status === "NEEDS_ACTION") return `Our team is sending your ${what} back by hand.`;
      return `Your ${what} is on its way back to how you paid.`;
    }
    if (refund.status === "SUCCEEDED") return `Your ${what} is back with you.`;
    if (refund.status === "SENT") return `${shop} says they sent your ${what}. Did it arrive?`;
    if (refund.sent_at) return `Your ${what} hasn't arrived. We asked ${shop} to check, and our team is watching.`;
    return `${shop} has to send your ${what} back.`;
  }
  if (refund.method === "PAYMONGO") {
    return refund.status === "SUCCEEDED" ? `SnapCos sent ${what} back.` : `SnapCos is sending ${what} back.`;
  }
  if (refund.status === "SUCCEEDED") return `You sent ${what} back.`;
  if (refund.status === "SENT") return `You sent ${what}. The renter hasn't said it arrived yet.`;
  if (refund.sent_at) return `The renter says the ${what} hasn't arrived. Check it went through.`;
  return `Send ${what} back.`;
}

export type RentalMove = "pay" | "pay-extra" | "arrived" | "send-back" | null;

export type RentalStory = {
  title: string;
  lead: string;
  /** The one thing the renter can do next, if anything. */
  move: RentalMove;
  /** Lower comes first. */
  urgency: number;
  label: Label;
};

export function costumeOf(reservation: ReservationWithItems) {
  return reservation.items?.[0]?.Costume ?? null;
}

export function paymentsFor(reservationId: number, payments: readonly Payment[]) {
  return payments.filter((payment) => payment.reservation_ids?.some((id) => Number(id) === reservationId));
}

export function extraToPay(reservation: ReservationWithItems) {
  return reservation.adjustments?.find((adjustment) => adjustment.status === "PENDING") ?? null;
}

export function amountPaid(reservation: ReservationWithItems) {
  const extras = (reservation.adjustments ?? [])
    .filter((adjustment) => adjustment.status === "PAID")
    .reduce((sum, adjustment) => sum + Number(adjustment.amount), 0);
  return Number(reservation.total_price) + Number(reservation.deposit_amount ?? 0) + extras;
}

const FINISHED: ReservationStatus[] = ["COMPLETED", "CANCELLED", "REJECTED_BY_VENDOR"];

export function isFinished(reservation: { status: ReservationStatus }) {
  return FINISHED.includes(reservation.status);
}

export function canCancel(reservation: { status: ReservationStatus }) {
  return ["PENDING_PAYMENT", "PENDING_VENDOR_REVIEW", "AWAITING_SURCHARGE_PAYMENT"].includes(reservation.status);
}

/** From the moment it ships until the return is accepted. */
export function canReportProblem(reservation: ReservationWithItems) {
  return (
    ["DELIVERY_SCHEDULED", "WITH_RENTER", "RETURN_PENDING", "RETURNED"].includes(reservation.status) &&
    !reservation.disputes?.some(isOpenDispute)
  );
}

/** What is going on with a rental today, in the renter's words. */
export function rentalStory(
  reservation: ReservationWithItems,
  payments: readonly Payment[] = [],
  today: IsoDay = manilaToday()
): RentalStory {
  const costume = costumeOf(reservation);
  const name = costume?.name ?? "Your costume";
  const shop = shopName(costume);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const plan = reservation.fulfillment;
  const pickup = plan?.outbound_method === "PICKUP";
  const dropOff = plan?.return_method === "PICKUP";
  const mine = paymentsFor(reservation.id, payments);
  const receiptSent = mine.some(
    (payment) =>
      payment.payment_purpose === "INITIAL_RESERVATION" && payment.status === "PENDING" && payment.provider !== "PAYMONGO"
  );
  const label = bookingLabel(reservation.status, "RENTER", { outbound: plan?.outbound_method, receiptSent });
  const story = (title: string, lead: string, move: RentalMove, urgency: number): RentalStory => ({
    title,
    lead,
    move,
    urgency,
    label
  });
  const wearDay = trip ? nearDay(trip.wear, today) : "";

  if (reservation.disputes?.some(isOpenDispute)) {
    return {
      ...story(`We're looking into ${name}.`, `You and ${shop} can both tell us what happened. The deposit stays put until we decide.`, null, 1),
      label: { label: "Problem reported", tone: "act" }
    };
  }

  switch (reservation.status) {
    case "PENDING_PAYMENT":
      if (receiptSent) {
        return story(`${shop} is checking your receipt.`, `You sent ${formatPeso(amountPaid(reservation))} for ${name}. Next, they say yes to your dates.`, null, 5);
      }
      return story(`Pay for ${name} to keep it.`, `${shop} is holding your dates, but only a paid booking can ship.`, "pay", 2);
    case "PENDING_VENDOR_REVIEW":
      return story(
        `${shop} still has to say yes.`,
        `You paid ${formatPeso(amountPaid(reservation))} for ${name}. If they can't do it, you get it all back.`,
        null,
        5
      );
    case "AWAITING_SURCHARGE_PAYMENT": {
      const extra = extraToPay(reservation);
      if (!extra) return story(`${shop} is working out your delivery.`, `They'll ask for a little extra for ${name}, or say yes as it is.`, null, 5);
      const note = extra.note?.trim();
      const waiting = mine.some(
        (payment) => payment.reservation_adjustment_id === extra.id && payment.status === "PENDING" && payment.provider !== "PAYMONGO"
      );
      if (waiting) return story(`${shop} is checking your receipt.`, `That's the extra for ${name}. Nothing else to do for now.`, null, 5);
      return story(
        `${shop} needs ${formatPeso(Number(extra.amount))} more.`,
        note ? `They said: ${note}` : `Your address is outside where they usually deliver.`,
        "pay-extra",
        2
      );
    }
    case "CONFIRMED":
      return story(
        trip && trip.arrives <= today ? `${name} should ship any minute.` : `${wearDay}, you're ${name}.`,
        trip
          ? pickup
            ? `Collect it from ${shop} on ${chipDay(trip.arrives)}.`
            : `${shop} is packing it. It arrives on ${chipDay(trip.arrives)}.`
          : `${shop} is packing it.`,
        null,
        4
      );
    case "DELIVERY_SCHEDULED":
      if (pickup) return story(`${name} is packed and waiting.`, `Collect it from ${shop}, and take a photo when you have it.`, "arrived", 0);
      return story(
        trip?.arrives === today ? `Today, ${name} arrives.` : `${name} is on the way.`,
        `${shop} handed it to the courier. Take a photo when it's in your hands.`,
        "arrived",
        0
      );
    case "WITH_RENTER":
      if (trip && trip.wear > today) {
        return story(`${wearDay}, you're ${name}.`, `It's with you. Send it back on ${chipDay(trip.sendBack)}.`, "send-back", 3);
      }
      if (trip && trip.wearUntil >= today) {
        return story(`Today, you're ${name}.`, `Enjoy it. Send it back on ${chipDay(trip.sendBack)}.`, "send-back", 3);
      }
      return story(
        trip && trip.sendBack < today ? `${name} was due back ${nearDay(trip.sendBack, today) === "Yesterday" ? "yesterday" : chipDay(trip.sendBack)}.` : `Time to send ${name} back.`,
        dropOff ? `Bring it to ${shop}. Take a photo first.` : `The courier collects it from you. Take a photo first.`,
        "send-back",
        1
      );
    case "RETURN_PENDING":
      return story(
        `${name} is on its way back.`,
        Number(reservation.deposit_amount)
          ? `${shop} checks it over, then your deposit comes back.`
          : `${shop} checks it over and that's it.`,
        null,
        6
      );
    case "RETURNED":
      return story(`${shop} has ${name} back.`, "They're checking it over now.", null, 6);
    case "COMPLETED":
      return story(`You were ${name}.`, trip ? `${chipDay(trip.wear)}, from ${shop}.` : `From ${shop}.`, null, 9);
    case "REJECTED_BY_VENDOR":
      return story(`${shop} couldn't do ${name}.`, plan?.vendor_approval_note?.trim() || "Pick another day, or another look.", null, 9);
    case "CANCELLED":
      return story(`${name} is cancelled.`, trip ? `It was for ${chipDay(trip.wear)}.` : "", null, 9);
    default:
      return story(name, "", null, 9);
  }
}

/** Every booking after checkout, the most pressing first and the finished ones newest first. */
export function sortRentals(
  reservations: readonly ReservationWithItems[],
  payments: readonly Payment[],
  today: IsoDay = manilaToday()
) {
  const active = reservations
    .filter((reservation) => reservation.status !== "CART" && !isFinished(reservation))
    .map((reservation) => ({ reservation, urgency: rentalStory(reservation, payments, today).urgency }))
    .sort(
      (a, b) =>
        a.urgency - b.urgency || (a.reservation.start_date ?? "9").localeCompare(b.reservation.start_date ?? "9")
    )
    .map(({ reservation }) => reservation);
  const past = reservations
    .filter(isFinished)
    .sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? "") || b.id - a.id);
  return { active, past };
}
