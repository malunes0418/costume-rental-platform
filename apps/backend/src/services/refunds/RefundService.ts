import { Op, type Transaction, type WhereOptions } from "sequelize";
import { sequelize } from "../../config/db";
import { amountDue, roundMoney } from "../../domain/bookingMoney";
import { Payment } from "../../models/Payment";
import {
  Refund,
  type RefundAttributes,
  type RefundPurpose,
  type RefundReason,
  type RefundStatus
} from "../../models/Refund";
import { Reservation } from "../../models/Reservation";
import { User } from "../../models/User";
import type { NotificationService } from "../NotificationService";
import { PayMongoApiError, type PayMongoClient } from "../paymongo/PayMongoClient";
import { idsOverlap, pesosToCentavos, readWebhookRefund, type PayMongoRefundRecord } from "../paymongo/payMongoStatus";
import { shopIdForReservation } from "../reservationOwner";

type RefundGateway = Pick<PayMongoClient, "createRefund" | "retrieveRefund" | "listPaymentRefunds">;

/** Long enough that a request still on its way cannot be mistaken for one that never arrived. */
const UNCLEAR_AFTER_MS = 5 * 60 * 1000;
export const SHOP_REFUND_OVERDUE_MS = 3 * 24 * 60 * 60 * 1000;

const OPEN_WITH_PROVIDER: RefundStatus[] = ["PENDING", "PROCESSING"];

const pesos = (value: number | string) => `₱${Number(value).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
const referenceFor = (refund: Refund) => `snapcos-refund-${refund.id}`;

export function presentRefund(refund: RefundAttributes | Refund) {
  const { proof_url, provider_refund_id: _provider, attempted_at: _attempted, ...rest } =
    refund instanceof Refund ? (refund.toJSON() as RefundAttributes) : refund;
  return { ...rest, amount: Number(rest.amount), proof_url: proof_url ? `/api/refunds/${rest.id}/proof` : null };
}

/** What renters and shops see. PayMongo's own error text stays with the SnapCos team. */
export function presentRefundForParticipants(refund: RefundAttributes | Refund) {
  const { failure_reason: _failure, ...rest } = presentRefund(refund);
  return rest;
}

/** PayMongo answered and said no. Busy (429) and server errors are worth another try. */
function isRefusal(error: unknown): error is PayMongoApiError {
  return (
    error instanceof PayMongoApiError && error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429
  );
}

export class RefundService {
  constructor(
    private gateway: RefundGateway,
    private notifications: Pick<NotificationService, "create" | "createForAdmin">
  ) {}

  /** Refunds everything paid for a booking that will not go ahead. Call inside the transaction that ends it. */
  async planBookingRefunds(
    reservation: Reservation,
    input: { reason: RefundReason; actorId: number; includeUncheckedReceipts?: boolean },
    transaction: Transaction
  ): Promise<Refund[]> {
    const payments = await this.paymentsFor(reservation, transaction);
    const refunds: Refund[] = [];
    for (const payment of payments) {
      const uncheckedReceipt = payment.provider === "MANUAL" && payment.status === "PENDING";
      if (payment.status !== "APPROVED" && !(uncheckedReceipt && input.includeUncheckedReceipts)) continue;
      const amount =
        payment.payment_purpose === "INITIAL_RESERVATION" ? amountDue(reservation) : Number(payment.amount);
      if (amount > 0) {
        refunds.push(await this.plan({ payment, reservation, purpose: "BOOKING", amount, ...input }, transaction));
      }
      if (uncheckedReceipt) {
        payment.status = "REJECTED";
        payment.notes = "The booking ended before this receipt was checked";
        await payment.save({ transaction });
      }
    }
    if (refunds.length && reservation.deposit_status === "HELD") {
      reservation.deposit_status = "RETURNING";
      await reservation.save({ transaction });
    }
    return refunds;
  }

  /** Returns the deposit after the costume is back. `amount` is lower only when a dispute lets the shop keep some. */
  async planDepositRefund(
    reservation: Reservation,
    input: { reason: RefundReason; actorId: number; amount?: number },
    transaction: Transaction
  ): Promise<Refund[]> {
    if (reservation.deposit_status !== "HELD") return [];
    const amount = roundMoney(input.amount ?? Number(reservation.deposit_amount));
    if (amount < 0 || amount > Number(reservation.deposit_amount)) {
      throw new Error("The deposit refund cannot be more than the deposit");
    }
    if (amount === 0) {
      reservation.deposit_status = "KEPT";
      await reservation.save({ transaction });
      return [];
    }
    const refund = await this.plan(
      { payment: await this.initialPayment(reservation, transaction), reservation, purpose: "DEPOSIT", ...input, amount },
      transaction
    );
    reservation.deposit_status = "RETURNING";
    await reservation.save({ transaction });
    return [refund];
  }

  async planRentalRefund(
    reservation: Reservation,
    input: { reason: RefundReason; actorId: number; amount: number },
    transaction: Transaction
  ): Promise<Refund[]> {
    if (input.amount === 0) return [];
    if (await Refund.count({ where: { reservation_id: reservation.id, purpose: "RENTAL" }, transaction })) {
      throw new Error("Part of this rental was already refunded");
    }
    const payment = await this.initialPayment(reservation, transaction);
    return [await this.plan({ payment, reservation, purpose: "RENTAL", ...input }, transaction)];
  }

  /** PayMongo took money for a booking that had already ended, or was paid another way. */
  async refundUnusedPayment(payment: Payment): Promise<void> {
    const refund = await sequelize.transaction(async (transaction) => {
      const reservation = await Reservation.findByPk(Number(payment.reservation_ids[0]), { transaction });
      if (!reservation) throw new Error("Reservation not found");
      return this.plan(
        {
          payment,
          reservation,
          purpose: "UNUSED",
          amount: Number(payment.amount),
          reason: "PAID_TOO_LATE",
          actorId: null
        },
        transaction
      );
    });
    await this.deliver([refund]);
  }

  /** Sends saved refunds on their way. Call after the transaction that planned them has committed. */
  async deliver(refunds: Refund[]): Promise<void> {
    for (const refund of refunds) {
      if (refund.method === "PAYMONGO") {
        await this.send(refund.id).catch((error) => this.logUnsent(refund.id, error));
        continue;
      }
      const reservation = await Reservation.findByPk(refund.reservation_id);
      const shopId = await shopIdForReservation(refund.reservation_id);
      if (!reservation || !shopId) continue;
      const renter = await User.findByPk(reservation.user_id);
      await this.notifications.create(
        shopId,
        "REFUND_TO_SEND",
        `Send ${pesos(refund.amount)} back`,
        `${renter?.name || "The renter"} is owed ${pesos(refund.amount)} for booking #${refund.reservation_id}. Send it, then add your proof in Bookings.`
      );
      await this.notifications.create(
        reservation.user_id,
        "REFUND_STARTED",
        `${pesos(refund.amount)} is coming back to you`,
        `You paid the shop directly for booking #${refund.reservation_id}, so the shop sends it back. We'll tell you when they have.`
      );
    }
  }

  /** Sends one PayMongo refund at most once, even if two requests or servers try together. */
  async send(refundId: number): Promise<void> {
    const refund = await Refund.findByPk(refundId, { include: [{ association: "payment" }] });
    if (!refund || refund.method !== "PAYMONGO" || refund.status !== "PENDING") return;
    const payment = (refund as Refund & { payment?: Payment }).payment;
    const paymentId = payment?.paymongo_payment_id;
    if (!paymentId) {
      await this.askTeam(refund, "PayMongo's payment number is missing, so send this refund from its dashboard.");
      return;
    }

    if (refund.attempted_at) {
      if (Date.now() - new Date(refund.attempted_at).getTime() < UNCLEAR_AFTER_MS) return;
      let found: PayMongoRefundRecord | null | "UNKNOWN";
      try {
        found = await this.findEarlierAttempt(refund, paymentId);
      } catch (error) {
        if (isRefusal(error)) await this.askTeam(refund, error.message);
        else this.logUnsent(refund.id, error);
        return;
      }
      if (found === "UNKNOWN") {
        await this.askTeam(refund, "PayMongo didn't confirm this refund. Check its dashboard before trying again.");
        return;
      }
      if (found) {
        await this.apply(refund, found);
        return;
      }
    }

    const [claimed] = await Refund.update(
      { attempted_at: new Date() },
      { where: { id: refund.id, status: "PENDING", attempted_at: refund.attempted_at } }
    );
    if (!claimed) return;

    try {
      const record = await this.gateway.createRefund({
        paymentId,
        amount: pesosToCentavos(Number(refund.amount)),
        reference: referenceFor(refund)
      });
      await this.apply(refund, record);
    } catch (error) {
      if (error instanceof PayMongoApiError && error.statusCode === 429) {
        await Refund.update({ attempted_at: null }, { where: { id: refund.id, status: "PENDING" } });
        return;
      }
      if (isRefusal(error)) {
        await this.askTeam(refund, error.message);
        return;
      }
      // A timeout or server error may still have gone through. The next check asks PayMongo before trying again.
      this.logUnsent(refund.id, error);
    }
  }

  /** PayMongo does not resend missed events, so this runs on a timer as well. */
  async checkOpenRefunds(): Promise<number> {
    const open = await Refund.findAll({
      where: { method: "PAYMONGO", status: { [Op.in]: OPEN_WITH_PROVIDER } },
      order: [["id", "ASC"]],
      limit: 200
    });
    for (const refund of open) {
      await this.refresh(refund).catch((error) => this.logUnsent(refund.id, error));
    }
    return open.length;
  }

  async handleWebhook(payload: unknown): Promise<boolean> {
    const event = readWebhookRefund(payload);
    if (!event) return false;
    const payments = event.paymentId
      ? await Payment.findAll({ where: { paymongo_payment_id: event.paymentId }, attributes: ["id"] })
      : [];
    const refunds = await Refund.findAll({
      where: {
        method: "PAYMONGO",
        status: { [Op.in]: OPEN_WITH_PROVIDER },
        [Op.or]: [
          ...(event.refundId ? [{ provider_refund_id: event.refundId }] : []),
          { payment_id: { [Op.in]: payments.map((payment) => payment.id) } }
        ]
      }
    });
    for (const refund of refunds) await this.refresh(refund);
    return true;
  }

  async markSentByShop(shopId: number, refundId: number, proofUrl: string, note?: string) {
    const refund = await this.changeShopRefund(refundId, ["NEEDS_ACTION"], async (row) => {
      if ((await shopIdForReservation(row.reservation_id)) !== Number(shopId)) throw new Error("Refund not found");
      row.status = "SENT";
      row.proof_url = proofUrl;
      row.note = note?.trim().slice(0, 500) || null;
      row.sent_at = new Date();
    });
    await this.notifyRenter(
      refund,
      "REFUND_SENT",
      `The shop sent ${pesos(refund.amount)} back`,
      `Check your account, then confirm it arrived for booking #${refund.reservation_id}.`
    );
    return presentRefundForParticipants(refund);
  }

  async confirmArrived(renterId: number, refundId: number) {
    const refund = await this.changeShopRefund(refundId, ["SENT"], async (row, transaction) => {
      await this.assertRenter(row, renterId, transaction);
      await this.settle(row, renterId, transaction);
    });
    return presentRefundForParticipants(refund);
  }

  async reportMissing(renterId: number, refundId: number) {
    const refund = await this.changeShopRefund(refundId, ["SENT"], async (row, transaction) => {
      await this.assertRenter(row, renterId, transaction);
      row.status = "NEEDS_ACTION";
      row.failure_reason = "The renter says this money hasn't arrived";
    });
    const shopId = await shopIdForReservation(refund.reservation_id);
    if (shopId) {
      await this.notifications.create(
        shopId,
        "REFUND_TO_SEND",
        `${pesos(refund.amount)} hasn't arrived`,
        `The renter can't see the refund for booking #${refund.reservation_id}. Check it went through, then add your proof again.`
      );
    }
    await this.notifications.createForAdmin(
      "REFUND_NEEDS_ACTION",
      "A shop refund hasn't arrived",
      `The renter for booking #${refund.reservation_id} says ${pesos(refund.amount)} from the shop hasn't arrived.`
    );
    return presentRefundForParticipants(refund);
  }

  /** For refunds the team sent by hand, or that they checked with both sides. */
  async settleByTeam(actorId: number, refundId: number, note: string) {
    if (!note?.trim()) throw new Error("Say how this refund was sent");
    const refund = await sequelize.transaction(async (transaction) => {
      const row = await this.lock(refundId, transaction);
      if (row.status !== "NEEDS_ACTION" && row.status !== "SENT") {
        throw new Error("Only refunds that need action can be marked as sent");
      }
      row.note = note.trim().slice(0, 500);
      await this.settle(row, actorId, transaction);
      return row;
    });
    await this.notifySettled(refund);
    return presentRefund(refund);
  }

  async retryByTeam(refundId: number) {
    await sequelize.transaction(async (transaction) => {
      const row = await this.lock(refundId, transaction);
      if (row.method !== "PAYMONGO" || row.status !== "NEEDS_ACTION") {
        throw new Error("Only PayMongo refunds that need action can be tried again");
      }
      row.status = "PENDING";
      row.provider_refund_id = null;
      row.failure_reason = null;
      // Old enough to be checked with PayMongo first, so a retry can never refund twice.
      if (row.attempted_at) row.attempted_at = new Date(0);
      await row.save({ transaction });
    });
    await this.send(refundId);
    return presentRefund(await this.find(refundId));
  }

  async getProofForViewer(viewer: { id: number; role: string }, refundId: number): Promise<string> {
    const refund = await this.find(refundId);
    if (!refund.proof_url) throw new Error("Refund proof not found");
    if (viewer.role === "ADMIN") return refund.proof_url;
    const reservation = await Reservation.findByPk(refund.reservation_id, { attributes: ["user_id"] });
    const allowed =
      Number(reservation?.user_id) === Number(viewer.id) ||
      (await shopIdForReservation(refund.reservation_id)) === Number(viewer.id);
    if (!allowed) throw new Error("Refund proof not found");
    return refund.proof_url;
  }

  async listForTeam(view: "attention" | "all" = "attention") {
    const refunds = await Refund.findAll({
      where: view === "all" ? {} : this.needsAttention(),
      include: [
        { association: "payment", attributes: ["id", "provider", "paymongo_payment_id"] },
        {
          association: "reservation",
          attributes: ["id", "status", "start_date", "end_date", "user_id"],
          include: [
            { model: User, attributes: ["id", "name", "email"] },
            {
              association: "items",
              attributes: ["id"],
              include: [
                {
                  association: "Costume",
                  attributes: ["id", "name", "owner_id"],
                  include: [{ association: "owner", attributes: ["id", "name"], include: ["VendorProfile"] }]
                }
              ]
            }
          ]
        }
      ],
      order: [["created_at", "ASC"]],
      limit: 200
    });
    return refunds.map((refund) => {
      const { reservation, payment, ...rest } = refund.toJSON() as any;
      const costume = reservation?.items?.[0]?.Costume;
      return {
        ...presentRefund(rest),
        costume_name: costume?.name ?? null,
        renter: reservation?.User ?? null,
        shop: costume?.owner
          ? { id: costume.owner.id, name: costume.owner.VendorProfile?.business_name || costume.owner.name }
          : null,
        paymongo_payment_id: payment?.paymongo_payment_id ?? null
      };
    });
  }

  async countNeedingAttention() {
    return Refund.count({ where: this.needsAttention() });
  }

  private needsAttention(): WhereOptions {
    return {
      [Op.or]: [
        { method: "PAYMONGO", status: "NEEDS_ACTION" },
        { method: "PAYMONGO", status: "PENDING", created_at: { [Op.lt]: new Date(Date.now() - 60 * 60 * 1000) } },
        {
          method: "SHOP",
          status: "NEEDS_ACTION",
          [Op.or]: [
            { created_at: { [Op.lt]: new Date(Date.now() - SHOP_REFUND_OVERDUE_MS) } },
            { failure_reason: { [Op.ne]: null } }
          ]
        }
      ]
    };
  }

  private async plan(
    input: {
      payment: Payment;
      reservation: Reservation;
      purpose: RefundPurpose;
      amount: number;
      reason: RefundReason;
      actorId: number | null;
    },
    transaction: Transaction
  ): Promise<Refund> {
    const amount = roundMoney(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Refund amount must be more than zero");

    // Locking the payment makes the "never more than was paid" check safe when two refunds are planned together.
    const payment = await Payment.findByPk(input.payment.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!payment) throw new Error("Payment not found");
    const earlier = await Refund.findAll({ where: { payment_id: payment.id }, transaction });
    const same = earlier.find(
      (refund) =>
        Number(refund.reservation_id) === Number(input.reservation.id) && refund.purpose === input.purpose
    );
    if (same) return same;
    const refunded = earlier.reduce((sum, refund) => sum + Number(refund.amount), 0);
    if (roundMoney(refunded + amount) > roundMoney(Number(payment.amount))) {
      throw new Error("Refunds cannot be more than what was paid");
    }

    const byShop = payment.provider !== "PAYMONGO";
    return Refund.create(
      {
        payment_id: payment.id,
        reservation_id: input.reservation.id,
        purpose: input.purpose,
        amount,
        method: byShop ? "SHOP" : "PAYMONGO",
        status: byShop ? "NEEDS_ACTION" : "PENDING",
        reason: input.reason,
        requested_by: input.actorId
      },
      { transaction }
    );
  }

  private async paymentsFor(reservation: Reservation, transaction: Transaction): Promise<Payment[]> {
    const payments = await Payment.findAll({ where: { user_id: reservation.user_id }, transaction });
    return payments.filter((payment) => idsOverlap(payment.reservation_ids || [], [reservation.id]));
  }

  private async initialPayment(reservation: Reservation, transaction: Transaction): Promise<Payment> {
    const payment = (await this.paymentsFor(reservation, transaction)).find(
      (candidate) => candidate.status === "APPROVED" && candidate.payment_purpose === "INITIAL_RESERVATION"
    );
    if (!payment) throw new Error("This booking has no payment to refund");
    return payment;
  }

  private async refresh(refund: Refund): Promise<void> {
    if (refund.provider_refund_id) {
      await this.apply(refund, await this.gateway.retrieveRefund(refund.provider_refund_id));
    } else {
      await this.send(refund.id);
    }
  }

  /** Looks for this refund on PayMongo's side. "UNKNOWN" means a person has to look. */
  private async findEarlierAttempt(refund: Refund, paymentId: string): Promise<PayMongoRefundRecord | null | "UNKNOWN"> {
    const records = await this.gateway.listPaymentRefunds(paymentId);
    if (!records) return "UNKNOWN";
    const live = records.filter((record) => record.status !== "failed");
    const match = live.find((record) => record.reference === referenceFor(refund));
    if (match) return match;
    const known = await Refund.findAll({
      where: { payment_id: refund.payment_id, provider_refund_id: { [Op.ne]: null } },
      attributes: ["provider_refund_id"]
    });
    const knownIds = new Set(known.map((row) => row.provider_refund_id));
    const amount = pesosToCentavos(Number(refund.amount));
    return live.some((record) => !record.reference && !knownIds.has(record.id) && record.amount === amount)
      ? "UNKNOWN"
      : null;
  }

  private async apply(refund: Refund, record: PayMongoRefundRecord): Promise<void> {
    if (!record.id) {
      this.logUnsent(refund.id, new Error("PayMongo returned no refund number"));
      return;
    }
    if (record.status === "failed") {
      await this.askTeam(refund, "PayMongo could not complete this refund.", record.id);
      return;
    }
    const settledRefund = await sequelize.transaction(async (transaction) => {
      const row = await this.lock(refund.id, transaction);
      if (!OPEN_WITH_PROVIDER.includes(row.status)) return null;
      const isNew = row.status === "PENDING";
      row.provider_refund_id = record.id;
      if (record.status === "succeeded") {
        await this.settle(row, null, transaction);
      } else {
        row.status = "PROCESSING";
        await row.save({ transaction });
      }
      return { row, isNew };
    });
    if (!settledRefund) return;
    if (settledRefund.row.status === "SUCCEEDED") {
      await this.notifySettled(settledRefund.row);
    } else if (settledRefund.isNew) {
      await this.notifyRenter(
        settledRefund.row,
        "REFUND_STARTED",
        `${pesos(refund.amount)} is on its way back`,
        `It goes back to however you paid for booking #${refund.reservation_id}. Your bank or wallet may take a few days to show it.`
      );
    }
  }

  private async askTeam(refund: Refund, reason: string, providerRefundId?: string): Promise<void> {
    const [changed] = await Refund.update(
      {
        status: "NEEDS_ACTION",
        failure_reason: reason.slice(0, 500),
        ...(providerRefundId ? { provider_refund_id: providerRefundId } : {}),
        updated_at: new Date()
      },
      { where: { id: refund.id, status: { [Op.in]: OPEN_WITH_PROVIDER } } }
    );
    if (!changed) return;
    await this.notifications.createForAdmin(
      "REFUND_NEEDS_ACTION",
      `A ${pesos(refund.amount)} refund needs you`,
      `Booking #${refund.reservation_id}: ${reason}`
    );
  }

  private async settle(row: Refund, actorId: number | null, transaction: Transaction): Promise<void> {
    row.status = "SUCCEEDED";
    row.failure_reason = null;
    row.settled_at = new Date();
    row.settled_by = actorId;
    await row.save({ transaction });

    if (row.purpose !== "BOOKING" && row.purpose !== "DEPOSIT") return;
    const reservation = await Reservation.findByPk(row.reservation_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (reservation?.deposit_status !== "RETURNING") return;
    const keptSome = row.purpose === "DEPOSIT" && Number(row.amount) < Number(reservation.deposit_amount);
    reservation.deposit_status = keptSome ? "PARTLY_KEPT" : "RETURNED";
    await reservation.save({ transaction });
  }

  private async changeShopRefund(
    refundId: number,
    from: RefundStatus[],
    change: (row: Refund, transaction: Transaction) => Promise<void>
  ): Promise<Refund> {
    return sequelize.transaction(async (transaction) => {
      const row = await this.lock(refundId, transaction);
      if (row.method !== "SHOP") throw new Error("Refund not found");
      const canChange = from.includes(row.status);
      await change(row, transaction);
      if (!canChange) throw new Error("This refund has already been updated. Refresh to see it.");
      await row.save({ transaction });
      return row;
    });
  }

  private async assertRenter(row: Refund, renterId: number, transaction: Transaction) {
    const reservation = await Reservation.findByPk(row.reservation_id, { attributes: ["user_id"], transaction });
    if (Number(reservation?.user_id) !== Number(renterId)) throw new Error("Refund not found");
  }

  private async lock(refundId: number, transaction: Transaction): Promise<Refund> {
    const row = await Refund.findByPk(refundId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!row) throw new Error("Refund not found");
    return row;
  }

  private async find(refundId: number): Promise<Refund> {
    const row = await Refund.findByPk(refundId);
    if (!row) throw new Error("Refund not found");
    return row;
  }

  private async notifySettled(refund: Refund) {
    await this.notifyRenter(
      refund,
      "REFUND_DONE",
      `${pesos(refund.amount)} has been refunded`,
      `Your ${refund.purpose === "DEPOSIT" ? "deposit" : "money"} for booking #${refund.reservation_id} is back with you.`
    );
  }

  private async notifyRenter(refund: Refund, type: string, title: string, message: string) {
    const reservation = await Reservation.findByPk(refund.reservation_id, { attributes: ["user_id"] });
    if (reservation) await this.notifications.create(reservation.user_id, type, title, message);
  }

  private logUnsent(refundId: number, error: unknown) {
    console.error(`[Refunds] Refund ${refundId} is not confirmed yet:`, error instanceof Error ? error.message : error);
  }
}
