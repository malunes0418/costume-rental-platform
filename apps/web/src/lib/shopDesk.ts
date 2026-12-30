import type { Payment } from "./account";
import { amountPaid, bookingLabel, costumeOf, extraToPay, isFinished, type Label } from "./bookingStatus";
import { isOpenDispute } from "./disputes";
import { formatPeso } from "./money";
import { waitsOnShop, type Refund } from "./refunds";
import type { ShopReservation } from "./vendor";
import { addDays, chipDay, daysBetween, manilaToday, nearDay, tripFromRange, wordyDay, type IsoDay } from "./wearDate";

/** Something only the shop can do. */
export type JobKind = "receipt" | "decide" | "pack" | "check" | "refund";

export type Job = {
  kind: JobKind;
  reservation: ShopReservation;
  title: string;
  lead: string;
  /** Lower comes first. */
  urgency: number;
  payment?: Payment;
  refund?: Refund;
};

/** "Bea S.", so a shop screen never shows a stranger's full name in passing. */
export function shortName(name: string | null | undefined) {
  const parts = name?.trim().split(/\s+/) ?? [];
  if (!parts[0]) return "The renter";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}

export function firstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] || "The renter";
}

const waitingReceipt = (payment: Payment) =>
  payment.status === "PENDING" && payment.provider !== "PAYMONGO" && Boolean(payment.proof_url);

/** What the shop earns if the rental goes ahead as booked. */
export function shopKeeps(reservation: ShopReservation, feeRate: number) {
  const plan = reservation.fulfillment;
  const courier = Number(plan?.outbound_fee ?? 0) + Number(plan?.return_fee ?? 0);
  const rental = Number(reservation.total_price) - courier;
  return { rental, keeps: Math.round(rental * (1 - feeRate) * 100) / 100 };
}

/** Everything this booking needs from the shop. Usually one thing, sometimes a refund as well. */
export function jobsFor(reservation: ShopReservation, feeRate: number, today: IsoDay = manilaToday()): Job[] {
  const jobs: Job[] = [];
  const costume = costumeOf(reservation)?.name ?? "the costume";
  const renter = firstName(reservation.User?.name);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const wear = trip ? wordyDay(trip.wear) : "";
  const add = (kind: JobKind, title: string, lead: string, urgency: number, extra: Partial<Job> = {}) =>
    jobs.push({ kind, reservation, title, lead, urgency, ...extra });

  const receipt = reservation.payments?.find(waitingReceipt);
  const disputed = reservation.disputes?.some(isOpenDispute);

  if (receipt && ["PENDING_PAYMENT", "AWAITING_SURCHARGE_PAYMENT"].includes(reservation.status)) {
    const extra = receipt.payment_purpose === "RESERVATION_ADJUSTMENT";
    add(
      "receipt",
      extra ? `${renter} paid the extra` : `${renter} paid for ${costume}`,
      `Check that ${formatPeso(Number(receipt.amount))} reached your account.${wear ? ` It's for ${wear}.` : ""}`,
      1,
      { payment: receipt }
    );
  } else if (reservation.status === "PENDING_VENDOR_REVIEW") {
    const { rental, keeps } = shopKeeps(reservation, feeRate);
    add(
      "decide",
      `${renter} wants ${costume}`,
      `${wear ? `For ${wear}. ` : ""}Paid ${formatPeso(amountPaid(reservation))}${Number(reservation.deposit_amount) ? " with the deposit" : ""}. You keep ${formatPeso(keeps)} of the ${formatPeso(rental)} rental.`,
      1
    );
  } else if (reservation.status === "CONFIRMED") {
    const gap = trip ? daysBetween(today, trip.arrives) : 0;
    const when = trip
      ? gap < 0
        ? `It should have arrived ${nearDay(trip.arrives, today) === "Yesterday" ? "yesterday" : `on ${chipDay(trip.arrives)}`}.`
        : `${renter} wears it ${lower(nearDay(trip.wear, today))}.`
      : `It's for ${renter}.`;
    add("pack", `Pack ${costume}`, `${when} Take a snap of everything in the box first.`, gap <= 0 ? 0 : 3 + gap);
  } else if (["RETURN_PENDING", "RETURNED"].includes(reservation.status) && !disputed) {
    add("check", `Check ${costume}`, `${renter} sent it back. Compare it with your packing snap.`, 2);
  }

  for (const refund of reservation.refunds ?? []) {
    if (!waitsOnShop(refund)) continue;
    add(
      "refund",
      `Send ${renter} ${formatPeso(Number(refund.amount))} back`,
      refund.sent_at
        ? `${renter} can't see it yet. Check it went through, then add your receipt again.`
        : refund.purpose === "DEPOSIT"
        ? refund.reason === "DISPUTE_DECISION"
          ? `The part of their deposit SnapCos gave back, for ${costume}.`
          : `Their deposit for ${costume}. It came back fine.`
        : refund.purpose === "RENTAL"
          ? `SnapCos decided this for ${costume}.`
          : `${costume} isn't going ahead, and they already paid you.`,
      2,
      { refund }
    );
  }
  return jobs;
}

function lower(day: string) {
  return ["Today", "Tomorrow", "Yesterday"].includes(day) ? day.toLowerCase() : `on ${day}`;
}

export function sortJobs(jobs: Job[]) {
  return [...jobs].sort(
    (a, b) =>
      a.urgency - b.urgency || (a.reservation.start_date ?? "9").localeCompare(b.reservation.start_date ?? "9")
  );
}

/** A box only needs packing from two days before it has to arrive. */
export function isForToday(job: Job, today: IsoDay = manilaToday()) {
  if (job.kind !== "pack" || !job.reservation.start_date) return true;
  return job.reservation.start_date <= addDays(today, 2);
}

/** The booking's status pill, on the shop's side. */
export function shopLabel(reservation: ShopReservation): Label {
  if (reservation.disputes?.some(isOpenDispute)) return { label: "Problem reported", tone: "act" };
  return bookingLabel(reservation.status, "SHOP", {
    outbound: reservation.fulfillment?.outbound_method,
    receiptSent: reservation.payments?.some(waitingReceipt)
  });
}

/** One line for a booking that needs nothing from the shop right now. */
export function shopNews(reservation: ShopReservation, today: IsoDay = manilaToday()) {
  const renter = firstName(reservation.User?.name);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const pickup = reservation.fulfillment?.outbound_method === "PICKUP";
  if (reservation.disputes?.some(isOpenDispute)) return "SnapCos is looking at the photos. The deposit stays put until we decide.";
  switch (reservation.status) {
    case "PENDING_PAYMENT":
      return `${renter} hasn't paid yet. You can say yes once they do.`;
    case "AWAITING_SURCHARGE_PAYMENT": {
      const extra = extraToPay(reservation);
      return extra ? `Waiting for ${renter} to pay the extra ${formatPeso(Number(extra.amount))}.` : `Waiting for ${renter} to pay the extra.`;
    }
    case "DELIVERY_SCHEDULED":
      return pickup ? `Packed and waiting for ${renter} to collect it.` : `On its way. ${renter} takes a snap when it lands.`;
    case "WITH_RENTER":
      if (!trip) return `${renter} has it.`;
      return trip.sendBack < today
        ? `${renter} should have sent it back ${lower(nearDay(trip.sendBack, today))}.`
        : `${renter} sends it back ${lower(nearDay(trip.sendBack, today))}.`;
    case "COMPLETED":
      return `${renter} brought it back and it's all settled.`;
    case "REJECTED_BY_VENDOR":
      return "You turned this one down.";
    case "CANCELLED":
      return `${renter}'s booking was cancelled.`;
    default:
      return "";
  }
}

export type ShopRentals = { todo: Job[]; going: ShopReservation[]; past: ShopReservation[] };

export function groupRentals(reservations: readonly ShopReservation[], feeRate: number, today: IsoDay = manilaToday()): ShopRentals {
  const booked = reservations.filter((reservation) => reservation.status !== "CART");
  const todo = sortJobs(booked.flatMap((reservation) => jobsFor(reservation, feeRate, today)));
  const busy = new Set(todo.map((job) => job.reservation.id));
  return {
    todo,
    going: booked
      .filter((reservation) => !isFinished(reservation) && !busy.has(reservation.id))
      .sort((a, b) => (a.start_date ?? "9").localeCompare(b.start_date ?? "9")),
    past: booked.filter(isFinished).sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? "") || b.id - a.id)
  };
}

export type RackBar = {
  id: number;
  who: string;
  /** Counted from today, first day is 0. */
  from: number;
  span: number;
  lane: number;
  waiting: boolean;
};

const NOT_YET = ["PENDING_PAYMENT", "PENDING_VENDOR_REVIEW", "AWAITING_SURCHARGE_PAYMENT"];
const ON_THE_RACK = [...NOT_YET, "CONFIRMED", "DELIVERY_SCHEDULED", "WITH_RENTER", "RETURN_PENDING", "RETURNED"];

/** Bars for one costume. A costume with two in stock can have two bookings side by side. */
export function rackBars(
  costumeId: number,
  reservations: readonly ShopReservation[],
  days: number,
  today: IsoDay = manilaToday()
): RackBar[] {
  const lanes: number[] = [];
  return reservations
    .filter(
      (reservation) =>
        ON_THE_RACK.includes(reservation.status) &&
        reservation.start_date &&
        reservation.end_date &&
        reservation.items?.some((item) => Number(item.costume_id) === costumeId)
    )
    .sort((a, b) => a.start_date!.localeCompare(b.start_date!))
    .flatMap((reservation) => {
      const from = Math.max(0, daysBetween(today, reservation.start_date!.slice(0, 10)));
      const to = Math.min(days - 1, daysBetween(today, reservation.end_date!.slice(0, 10)));
      if (to < from) return [];
      let lane = lanes.findIndex((end) => end < from);
      if (lane < 0) lane = lanes.length;
      lanes[lane] = to;
      return [
        {
          id: reservation.id,
          who: shortName(reservation.User?.name),
          from,
          span: to - from + 1,
          lane,
          waiting: NOT_YET.includes(reservation.status)
        }
      ];
    });
}
