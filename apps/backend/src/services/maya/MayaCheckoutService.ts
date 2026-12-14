import crypto from "crypto";
import { Op } from "sequelize";
import type { CreateMayaCheckoutRequest } from "../../dto/payment.dto";
import { Costume } from "../../models/Costume";
import { Payment } from "../../models/Payment";
import type { PaymentAttributes } from "../../models/Payment";
import { Reservation } from "../../models/Reservation";
import { ReservationAdjustment } from "../../models/ReservationAdjustment";
import { ReservationItem } from "../../models/ReservationItem";
import { User } from "../../models/User";
import { NotificationService } from "../NotificationService";
import { PaymentService } from "../PaymentService";
import { HttpError } from "./httpError";
import { MayaClient, type MayaCheckoutRecord } from "./MayaClient";
import type { MayaEnvironmentConfig } from "./mayaConfig";
import {
  idsOverlap,
  lineAmounts,
  money,
  moneyEquals,
  readMayaMoney,
  sameIdSet,
  mayaReceiptNumber,
  settlementFromRecord,
  splitBuyerName
} from "./mayaStatus";

const CHECKOUT_TTL_MS = 50 * 60 * 1000;

export interface MayaCheckoutResult {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
}

export interface MayaSyncResult {
  status: "PAID" | "FAILED" | "PENDING";
  payment: PaymentAttributes;
}

type LoadedReservation = Reservation & {
  items?: Array<ReservationItem & { Costume?: Costume }>;
};

export class MayaCheckoutService {
  constructor(
    private gateway: Pick<MayaClient, "createCheckout" | "retrieveCheckout">,
    private paymentService: Pick<PaymentService, "approveCapturedPayment" | "rejectOpenPayment">,
    private notificationService: NotificationService,
    private config: MayaEnvironmentConfig
  ) {}

  async createCheckout(userId: number, body: CreateMayaCheckoutRequest): Promise<MayaCheckoutResult> {
    this.assertConfigured();
    const adjustmentId = this.parseAdjustmentId(body.reservationAdjustmentId);
    if (adjustmentId) {
      return this.createAdjustmentCheckout(userId, adjustmentId);
    }
    return this.createInitialCheckout(userId, this.parseReservationIds(body.reservationIds));
  }

  async syncByReference(userId: number, reference: string): Promise<MayaSyncResult> {
    this.assertConfigured();
    const payment = await Payment.findOne({
      where: { request_reference: reference, user_id: userId, provider: "MAYA" }
    });
    if (!payment) {
      throw new HttpError("Maya payment not found", 404);
    }
    const status = await this.syncPayment(payment);
    const fresh = await Payment.findByPk(payment.id);
    return { status, payment: this.present(fresh || payment) };
  }

  async handleWebhook(payload: unknown): Promise<void> {
    this.assertConfigured();
    const record = (payload || {}) as MayaCheckoutRecord;
    const reference = typeof record.requestReferenceNumber === "string" ? record.requestReferenceNumber : "";
    const checkoutId = String(record.id || record.checkoutId || "");
    const payment = reference
      ? await Payment.findOne({ where: { request_reference: reference, provider: "MAYA" } })
      : checkoutId
        ? await Payment.findOne({ where: { maya_checkout_id: checkoutId, provider: "MAYA" } })
        : null;
    if (!payment) return;
    await this.syncPayment(payment, record);
  }

  private assertConfigured() {
    if (!this.config.enabled) {
      throw new HttpError("Maya checkout is not configured", 503);
    }
  }

  private async createInitialCheckout(userId: number, reservationIds: number[]): Promise<MayaCheckoutResult> {
    const reservations = await this.loadReservations(userId, reservationIds);
    const existing = await this.findOpenPayments(userId);
    const reusable = this.reusableCheckout(existing, reservationIds);
    if (reusable) return reusable;

    await this.rejectStaleMayaCheckouts(existing, reservationIds);
    this.assertNoBlockingPayment(existing, reservationIds);

    const amounts = lineAmounts(reservations.map((reservation) => Number(reservation.total_price)));
    const amount = money(amounts.reduce((sum, value) => sum + value, 0));
    const reference = newReference();
    const payment = await Payment.create({
      reservation_ids: reservationIds,
      user_id: userId,
      amount,
      status: "PENDING",
      payment_purpose: "INITIAL_RESERVATION",
      provider: "MAYA",
      request_reference: reference,
      provider_status: "CHECKOUT_PENDING"
    });

    return this.openCheckout(payment, reservations, amounts, reference);
  }

  private async createAdjustmentCheckout(userId: number, adjustmentId: number): Promise<MayaCheckoutResult> {
    const adjustment = await ReservationAdjustment.findByPk(adjustmentId);
    if (!adjustment) throw new HttpError("Reservation adjustment not found", 404);

    const reservation = await Reservation.findOne({
      where: { id: adjustment.reservation_id, user_id: userId },
      include: [
        {
          model: ReservationItem,
          as: "items",
          required: true,
          include: [{ model: Costume, attributes: ["id", "name", "owner_id"], required: true }]
        }
      ]
    });
    if (!reservation) throw new HttpError("Reservation not found", 404);
    if (reservation.status !== "AWAITING_SURCHARGE_PAYMENT") {
      throw new HttpError("Reservation is not awaiting surcharge payment", 400);
    }
    if (adjustment.status !== "PENDING") {
      throw new HttpError("Reservation adjustment is no longer awaiting payment", 400);
    }

    const existing = await Payment.findAll({
      where: {
        reservation_adjustment_id: adjustment.id,
        status: { [Op.in]: ["PENDING", "APPROVED"] }
      }
    });
    const reusable = existing.find(
      (payment) => payment.provider === "MAYA" && payment.status === "PENDING" && this.isFresh(payment)
    );
    if (reusable?.checkout_url && reusable.request_reference) {
      return {
        checkoutUrl: reusable.checkout_url,
        reference: reusable.request_reference,
        paymentId: reusable.id,
        resumed: true
      };
    }
    for (const payment of existing) {
      if (payment.provider === "MAYA" && payment.status === "PENDING") {
        await this.paymentService.rejectOpenPayment(payment.id, "Maya checkout session was replaced", { silent: true });
      } else if (payment.status === "PENDING" || payment.status === "APPROVED") {
        throw new HttpError("A surcharge payment has already been submitted for this adjustment", 400);
      }
    }

    const amount = money(Number(adjustment.amount));
    const reference = newReference();
    const payment = await Payment.create({
      reservation_ids: [reservation.id],
      user_id: userId,
      amount,
      status: "PENDING",
      payment_purpose: "RESERVATION_ADJUSTMENT",
      reservation_adjustment_id: adjustment.id,
      provider: "MAYA",
      request_reference: reference,
      provider_status: "CHECKOUT_PENDING"
    });

    return this.openCheckout(payment, [reservation as LoadedReservation], [amount], reference, "Supplemental charge");
  }

  private async openCheckout(
    payment: Payment,
    reservations: LoadedReservation[],
    amounts: number[],
    reference: string,
    itemNameOverride?: string
  ): Promise<MayaCheckoutResult> {
    const buyer = await User.findByPk(payment.user_id);
    const name = splitBuyerName(buyer?.name);
    const total = money(amounts.reduce((sum, value) => sum + value, 0));

    try {
      const session = await this.gateway.createCheckout({
        totalAmount: {
          value: total,
          currency: "PHP",
          details: { subtotal: total }
        },
        buyer: {
          firstName: name.firstName,
          lastName: name.lastName,
          contact: buyer?.email ? { email: buyer.email } : undefined
        },
        items: reservations.map((reservation, index) => {
          const costumeName = reservation.items?.[0]?.Costume?.name;
          return {
            name: clip(itemNameOverride || costumeName || `Reservation #${reservation.id}`, 100),
            quantity: "1",
            code: `RSV-${reservation.id}`,
            description: "Costume rental",
            amount: { value: amounts[index] },
            totalAmount: { value: amounts[index] }
          };
        }),
        redirectUrl: {
          success: this.returnUrl("success", reference),
          failure: this.returnUrl("failure", reference),
          cancel: this.returnUrl("cancel", reference)
        },
        requestReferenceNumber: reference,
        metadata: { paymentId: String(payment.id) }
      });

      payment.maya_checkout_id = session.checkoutId;
      payment.checkout_url = session.redirectUrl;
      payment.provider_status = "AWAITING_PAYMENT";
      await payment.save();

      return {
        checkoutUrl: session.redirectUrl,
        reference,
        paymentId: payment.id,
        resumed: false
      };
    } catch (error) {
      payment.status = "REJECTED";
      payment.provider_status = "CHECKOUT_FAILED";
      payment.notes = "Maya checkout could not be started";
      await payment.save();
      if (error instanceof HttpError) throw error;
      console.error("[Maya] Create checkout failed:", error instanceof Error ? error.message : error);
      throw new HttpError("Maya checkout could not be started. Try again in a moment.", 502);
    }
  }

  private async syncPayment(payment: Payment, hint?: MayaCheckoutRecord): Promise<"PAID" | "FAILED" | "PENDING"> {
    if (payment.status === "APPROVED") return "PAID";
    if (payment.status === "REJECTED") return "FAILED";
    if (!payment.maya_checkout_id) return "PENDING";

    const retrieved = await this.gateway.retrieveCheckout(payment.maya_checkout_id);
    if (!this.referenceMatches(retrieved, payment)) {
      payment.provider_status = "REFERENCE_MISMATCH";
      await payment.save();
      return "PENDING";
    }

    const record = this.paidRecord(retrieved, hint, payment);
    const settlement = settlementFromRecord(record);
    if (settlement === "PAID") {
      const charged = readMayaMoney(record);
      if (charged.currency !== "PHP" || !moneyEquals(charged.amount, Number(payment.amount))) {
        payment.provider_status = "AMOUNT_MISMATCH";
        payment.notes = "Maya amount did not match the reservation total";
        await payment.save();
        console.error(
          `[Maya] Amount mismatch for payment ${payment.id}: expected ${payment.amount} PHP, Maya reported ${charged.amount} ${charged.currency}`
        );
        return "PENDING";
      }

      const receipt = mayaReceiptNumber(record);
      if (receipt) payment.maya_receipt_number = receipt;
      payment.provider_status = "PAYMENT_SUCCESS";
      await payment.save();
      const result = await this.paymentService.approveCapturedPayment(
        payment.id,
        receipt ? `Maya receipt ${receipt}` : "Paid with Maya"
      );
      if (!result.alreadySettled) {
        await this.notifyVendors(payment);
      }
      return "PAID";
    }

    if (settlement === "FAILED" || settlement === "EXPIRED" || settlement === "CANCELLED") {
      payment.provider_status = settlement;
      await payment.save();
      await this.paymentService.rejectOpenPayment(
        payment.id,
        settlement === "CANCELLED"
          ? "Maya checkout was cancelled"
          : settlement === "EXPIRED"
            ? "Maya checkout expired"
            : "Maya payment failed"
      );
      return "FAILED";
    }

    payment.provider_status = settlement;
    await payment.save();
    return "PENDING";
  }

  private async notifyVendors(payment: Payment) {
    const reservations = await Reservation.findAll({
      where: { id: payment.reservation_ids || [] },
      include: [
        {
          model: ReservationItem,
          as: "items",
          required: false,
          include: [{ model: Costume, attributes: ["owner_id"], required: false }]
        }
      ]
    });
    const vendorIds = new Set<number>();
    for (const reservation of reservations) {
      const items = ((reservation as { items?: Array<{ Costume?: { owner_id?: number } }> }).items || []);
      for (const item of items) {
        const vendorId = Number(item.Costume?.owner_id);
        if (vendorId) vendorIds.add(vendorId);
      }
    }
    const label = (payment.reservation_ids || []).map((id) => `#${id}`).join(", ");
    for (const vendorId of vendorIds) {
      await this.notificationService.create(
        vendorId,
        "PAYMENT_APPROVED",
        "Maya payment received",
        `Maya confirmed payment for reservation${(payment.reservation_ids || []).length === 1 ? "" : "s"} ${label}. Review the booking to continue.`
      );
    }
  }

  private async loadReservations(userId: number, reservationIds: number[]): Promise<LoadedReservation[]> {
    const reservations = (await Reservation.findAll({
      where: { id: reservationIds, user_id: userId },
      include: [
        {
          model: ReservationItem,
          as: "items",
          required: true,
          include: [{ model: Costume, attributes: ["id", "name", "owner_id"], required: true }]
        }
      ]
    })) as LoadedReservation[];

    if (reservations.length !== reservationIds.length) {
      throw new HttpError("One or more reservations were not found", 404);
    }
    for (const reservation of reservations) {
      if (reservation.status !== "PENDING_PAYMENT") {
        throw new HttpError(`Reservation ${reservation.id} is not awaiting payment`, 400);
      }
    }

    const vendorIds = new Set<number>();
    for (const reservation of reservations) {
      for (const item of reservation.items || []) {
        const vendorId = Number(item.Costume?.owner_id);
        if (vendorId) vendorIds.add(vendorId);
      }
    }
    if (vendorIds.size > 1) {
      throw new HttpError("Reservations from different vendors must be paid separately", 400);
    }

    return reservations;
  }

  private async findOpenPayments(userId: number) {
    return Payment.findAll({
      where: { user_id: userId, status: { [Op.in]: ["PENDING", "APPROVED"] } }
    });
  }

  private reusableCheckout(payments: Payment[], reservationIds: number[]): MayaCheckoutResult | null {
    const match = payments.find(
      (payment) =>
        payment.provider === "MAYA" &&
        payment.status === "PENDING" &&
        payment.payment_purpose === "INITIAL_RESERVATION" &&
        payment.checkout_url &&
        payment.request_reference &&
        sameIdSet(payment.reservation_ids || [], reservationIds) &&
        this.isFresh(payment)
    );
    if (!match?.checkout_url || !match.request_reference) return null;
    return {
      checkoutUrl: match.checkout_url,
      reference: match.request_reference,
      paymentId: match.id,
      resumed: true
    };
  }

  private async rejectStaleMayaCheckouts(payments: Payment[], reservationIds: number[]) {
    for (const payment of payments) {
      if (
        payment.provider === "MAYA" &&
        payment.status === "PENDING" &&
        sameIdSet(payment.reservation_ids || [], reservationIds)
      ) {
        await this.paymentService.rejectOpenPayment(payment.id, "Maya checkout session was replaced", { silent: true });
        payment.status = "REJECTED";
    }
  }
  }

  private assertNoBlockingPayment(payments: Payment[], reservationIds: number[]) {
    const blocking = payments.find(
      (payment) =>
        (payment.status === "PENDING" || payment.status === "APPROVED") &&
        idsOverlap(payment.reservation_ids || [], reservationIds)
    );
    if (!blocking) return;
    if (blocking.provider === "MAYA" && blocking.status === "PENDING") {
      throw new HttpError(
        "A Maya checkout is already open for one or more of these reservations. Finish that checkout, or pay the same costumes together.",
        400
      );
    }
    throw new HttpError("Payment has already been submitted for one or more selected reservations", 400);
  }

  private isFresh(payment: Payment) {
    const created = new Date(payment.created_at).getTime();
    return Boolean(payment.checkout_url) && Number.isFinite(created) && Date.now() - created < CHECKOUT_TTL_MS;
  }

  /**
   * Checkout GET can stay COMPLETED without paymentStatus after Maya has
   * already sent PAYMENT_SUCCESS. Use that webhook only when it names this
   * checkout and the retrieve is not an explicit failure or an unpaid session.
   */
  private paidRecord(retrieved: MayaCheckoutRecord, hint: MayaCheckoutRecord | undefined, payment: Payment): MayaCheckoutRecord {
    if (settlementFromRecord(retrieved) !== "PENDING" || !hint) return retrieved;
    if (settlementFromRecord(hint) !== "PAID" || !this.referenceMatches(hint, payment)) return retrieved;
    const retrievedStatus = String(retrieved.status || "").toUpperCase();
    if (retrievedStatus !== "COMPLETED") return retrieved;
    return {
      ...retrieved,
      paymentStatus: hint.paymentStatus || retrieved.paymentStatus,
      receiptNumber: retrieved.receiptNumber || hint.receiptNumber,
      paymentDetails: retrieved.paymentDetails || hint.paymentDetails,
      totalAmount: retrieved.totalAmount?.value != null ? retrieved.totalAmount : hint.totalAmount,
      amount: retrieved.amount != null ? retrieved.amount : hint.amount,
      currency: retrieved.currency || hint.currency
    };
  }

  private referenceMatches(record: MayaCheckoutRecord, payment: Payment) {
    if (!record.requestReferenceNumber) {
      const id = String(record.id || record.checkoutId || "");
      return Boolean(id) && id === payment.maya_checkout_id;
    }
    return record.requestReferenceNumber === payment.request_reference;
  }

  private returnUrl(result: "success" | "failure" | "cancel", reference: string) {
    const url = new URL("/payments/maya/return", this.config.frontendBaseUrl);
    url.searchParams.set("result", result);
    url.searchParams.set("ref", reference);
    return url.toString();
  }

  private present(payment: Payment): PaymentAttributes {
    return {
      ...payment.toJSON(),
      proof_url: payment.proof_url ? `/api/payments/${payment.id}/proof` : null
    };
  }

  private parseReservationIds(reservationIds: CreateMayaCheckoutRequest["reservationIds"]) {
    let parsed: number[] = [];
    if (Array.isArray(reservationIds)) parsed = reservationIds.map(Number);
    else if (typeof reservationIds === "string" && reservationIds.trim()) {
      try {
        const json = JSON.parse(reservationIds) as unknown;
        parsed = Array.isArray(json) ? json.map(Number) : [Number(reservationIds)];
      } catch {
        parsed = reservationIds.split(",").map(Number);
      }
    }
    parsed = [...new Set(parsed)];
    if (!parsed.length || parsed.some((value) => !Number.isInteger(value) || value <= 0)) {
      throw new HttpError("Invalid reservation IDs", 400);
    }
    return parsed;
  }

  private parseAdjustmentId(value: CreateMayaCheckoutRequest["reservationAdjustmentId"]) {
    if (value === undefined || value === null || value === "") return null;
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError("Invalid reservation adjustment ID", 400);
    return id;
  }
}

function newReference() {
  return `cr${crypto.randomBytes(16).toString("hex")}`;
}

function clip(value: string, max: number) {
  return value.length <= max ? value : value.slice(0, max);
}
