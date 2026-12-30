import type { AdminAuditEntry, AdminOverview, AdminRefund, AdminReservation } from "./admin";
import { bookingLabel, type Label } from "./bookingStatus";
import { isOpenDispute, type Dispute, type DisputeStatus } from "./disputes";
import { formatPeso } from "./money";
import type { ReservationStatus } from "./reservationStatus";
import { manilaDayOf, wordyDay } from "./wearDate";

export type QueueKey = "shops" | "costumes" | "disputes" | "refunds" | "payouts";

export function queueCounts({ queues }: AdminOverview): Record<QueueKey, number> {
  return {
    shops: queues.pendingVendors,
    costumes: queues.flaggedCostumes + queues.openReports,
    disputes: queues.openDisputes,
    refunds: queues.refundsToCheck,
    payouts: queues.shopsToPay + queues.pendingPayouts
  };
}

export type RentalGroup = "waiting" | "running" | "finished" | "stopped";

export function rentalGroup(status: ReservationStatus): RentalGroup {
  switch (status) {
    case "CONFIRMED":
    case "DELIVERY_SCHEDULED":
    case "WITH_RENTER":
    case "RETURN_PENDING":
    case "RETURNED":
      return "running";
    case "COMPLETED":
      return "finished";
    case "CANCELLED":
    case "REJECTED_BY_VENDOR":
      return "stopped";
    default:
      return "waiting";
  }
}

const TEAM_LABELS: Partial<Record<ReservationStatus, Label>> = {
  PENDING_VENDOR_REVIEW: { label: "Shop hasn't answered", tone: "wait" },
  CONFIRMED: { label: "Shop is packing it", tone: "good" },
  RETURNED: { label: "Back at the shop", tone: "wait" },
  REJECTED_BY_VENDOR: { label: "Shop said no", tone: "quiet" }
};

/** The status pill as someone outside the booking would say it. */
export function teamLabel(reservation: Pick<AdminReservation, "status" | "disputes" | "fulfillment">): Label {
  if (reservation.disputes?.some(isOpenDispute)) return { label: "Problem reported", tone: "act" };
  return (
    TEAM_LABELS[reservation.status] ??
    bookingLabel(reservation.status, "SHOP", { outbound: reservation.fulfillment?.outbound_method })
  );
}

export type TeamMove = { to: ReservationStatus; label: string; sure: string; stops?: boolean };

const CANCEL: TeamMove = {
  to: "CANCELLED",
  label: "Cancel and refund",
  sure: "The booking ends and everything the renter paid goes back to them. Both sides are told.",
  stops: true
};

const MOVES: Partial<Record<ReservationStatus, TeamMove[]>> = {
  PENDING_PAYMENT: [
    { to: "PENDING_VENDOR_REVIEW", label: "Send it to the shop", sure: "This only works once the payment has been accepted." },
    CANCEL
  ],
  PENDING_VENDOR_REVIEW: [
    { to: "CONFIRMED", label: "Say yes for the shop", sure: "The booking is confirmed and the shop has to pack it." },
    CANCEL
  ],
  AWAITING_SURCHARGE_PAYMENT: [
    { to: "CONFIRMED", label: "Confirm without the extra fee", sure: "The booking goes ahead before the extra is paid." },
    CANCEL
  ],
  CONFIRMED: [
    { to: "DELIVERY_SCHEDULED", label: "Mark it sent", sure: "Use this if the shop sent it but couldn't add a snap." },
    CANCEL
  ],
  DELIVERY_SCHEDULED: [
    { to: "WITH_RENTER", label: "Mark it arrived", sure: "Use this if the renter has it but couldn't add a snap." },
    CANCEL
  ],
  WITH_RENTER: [
    { to: "RETURN_PENDING", label: "Mark it sent back", sure: "Use this if the renter sent it but couldn't add a snap." }
  ],
  RETURN_PENDING: [
    { to: "RETURNED", label: "Mark it returned", sure: "Use this if the shop has it back but hasn't said so." }
  ],
  RETURNED: [
    { to: "COMPLETED", label: "Finish it", sure: "The deposit goes back to the renter and the shop gets its share." }
  ]
};

/** What the team can do when neither side can. The API keeps the same order. */
export function teamMoves(status: ReservationStatus, disputed = false): TeamMove[] {
  // The API won't finish a booking while a dispute is open: the decision does that.
  return (MOVES[status] ?? []).filter((move) => !disputed || move.to !== "COMPLETED");
}

const REFUND_FOR: Record<AdminRefund["purpose"], string> = {
  BOOKING: "A cancelled booking",
  DEPOSIT: "A deposit",
  RENTAL: "A dispute",
  UNUSED: "A payment that came too late"
};

export type RefundStory = {
  about: string;
  news: string;
  label: Label;
  canRetry: boolean;
  canSettle: boolean;
};

/** What happened to a refund, and what the team can still do about it. */
export function refundStory(refund: AdminRefund): RefundStory {
  const shop = refund.shop?.name ?? "The shop";
  const asked = refund.created_at ? wordyDay(manilaDayOf(refund.created_at)) : "";
  const stuck = refund.status === "NEEDS_ACTION";
  const base = { about: `${REFUND_FOR[refund.purpose]}, ${refund.costume_name ?? "costume"}`, canRetry: false, canSettle: false };

  if (refund.status === "SUCCEEDED") {
    return { ...base, news: refund.note || "It's back with the renter.", label: { label: "Done", tone: "quiet" } };
  }
  if (refund.method === "SHOP") {
    if (refund.status === "SENT") {
      return {
        ...base,
        news: `${shop} says it's sent. The renter hasn't said it arrived.`,
        label: { label: "Sent", tone: "wait" },
        canSettle: true
      };
    }
    return {
      ...base,
      news: refund.sent_at
        ? `${shop} says they sent it, but it hasn't arrived.`
        : `${shop} hasn't sent it yet${asked ? `. Asked on ${asked}` : ""}.`,
      label: { label: refund.sent_at ? "Not arrived" : "Shop has to send it", tone: "act" },
      canSettle: stuck
    };
  }
  if (stuck) {
    return {
      ...base,
      news: refund.failure_reason || "PayMongo couldn't send it.",
      label: { label: "Didn't go through", tone: "act" },
      canRetry: true,
      canSettle: true
    };
  }
  return { ...base, news: "PayMongo is sending it.", label: { label: "On its way", tone: "wait" } };
}

export type DisputeAsk = {
  /** The most that can go to the shop. Zero when the deposit isn't decided here. */
  deposit: number;
  rental: number;
  /** The costume is still out, so the team chooses whether the booking ends now. */
  canEnd: boolean;
};

export function disputeAsk({ booking }: Pick<Dispute, "booking">): DisputeAsk {
  return {
    deposit: booking.deposit_status === "HELD" ? Number(booking.deposit_amount) : 0,
    rental: Number(booking.total_price),
    canEnd: booking.status === "WITH_RENTER" || booking.status === "RETURN_PENDING"
  };
}

/** Reads a money box. Null when it isn't an amount between zero and `max`. */
export function readPesos(text: string, max: number): number | null {
  const amount = text.trim() ? Number(text) : 0;
  if (!Number.isFinite(amount) || amount < 0 || amount > max) return null;
  return Math.round(amount * 100) / 100;
}

export function decisionLines(
  { deposit, end, toShop, rental }: { deposit: number; end: boolean; toShop: number; rental: number },
  names: { renter: string; shop: string }
): string[] {
  const lines: string[] = [];
  if (deposit && end) {
    if (toShop) lines.push(`${names.shop} gets ${formatPeso(toShop)} of the deposit.`);
    if (deposit - toShop > 0) lines.push(`${formatPeso(deposit - toShop)} of the deposit goes back to ${names.renter}.`);
  }
  if (rental) lines.push(`${names.renter} gets ${formatPeso(rental)} of the rental back.`);
  if (!lines.length) lines.push("No money moves.");
  lines.push(end ? "The booking finishes." : "The booking carries on.");
  return lines;
}

export function disputeLabel(status: DisputeStatus): Label {
  switch (status) {
    case "OPEN":
      return { label: "New", tone: "act" };
    case "IN_REVIEW":
      return { label: "Being checked", tone: "wait" };
    case "RESOLVED":
      return { label: "Decided", tone: "quiet" };
    case "CLOSED":
      return { label: "Closed", tone: "quiet" };
  }
}

const AUDIT: Record<string, string> = {
  "reservation.status_update": "Moved booking",
  "costume.status_update": "Changed costume",
  "costume.bulk_status_update": "Changed costume",
  "vendor.approve": "Approved shop",
  "vendor.reject": "Turned down shop",
  "user.role_update": "Changed what a person can do, user",
  "settings.update": "Changed the settings",
  "dispute.create": "Opened dispute",
  "dispute.status_update": "Moved dispute",
  "dispute.decide": "Decided dispute",
  "refund.retry": "Tried a refund again, refund",
  "refund.settle": "Marked a refund as sent, refund",
  "moderation.report_create": "Wrote report",
  "moderation.report_resolve": "Settled report",
  "moderation.report_dismiss": "Dismissed report",
  "payout.create": "Made payout",
  "payout.mark_paid": "Sent payout",
  "payout.mark_failed": "Marked payout as failed,",
  "payout.entry_hold": "Held earning",
  "payout.entry_release": "Released earning",
  "payout.sync_entries": "Updated what shops are owed",
  "dispute.message_add": "Wrote in dispute"
};

export function auditTitle({ action, entity_id, entity_type }: Pick<AdminAuditEntry, "action" | "entity_id" | "entity_type">) {
  const known = AUDIT[action];
  const what = known ?? `${action.replace(/[._]/g, " ")}, ${entity_type.replace(/_/g, " ")}`;
  return entity_id ? `${what} ${entity_id}` : what;
}
