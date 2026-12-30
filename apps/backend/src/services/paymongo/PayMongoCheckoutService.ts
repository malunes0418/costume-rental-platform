import crypto from "crypto";
import { Op } from "sequelize";
import type { CreatePayMongoCheckoutRequest } from "../../dto/payment.dto";
import { amountDue } from "../../domain/bookingMoney";
import { Costume } from "../../models/Costume";
import { Payment } from "../../models/Payment";
import type { PaymentAttributes } from "../../models/Payment";
import { Reservation } from "../../models/Reservation";
import { ReservationAdjustment } from "../../models/ReservationAdjustment";
import { ReservationItem } from "../../models/ReservationItem";
import { User } from "../../models/User";
import { NotificationService } from "../NotificationService";
import { PaymentNoLongerNeededError, PaymentService } from "../PaymentService";
import type { RefundService } from "../refunds/RefundService";
import { HttpError } from "./httpError";
import { PayMongoClient, type PayMongoCheckoutCreateInput } from "./PayMongoClient";
import type { PayMongoEnvironmentConfig } from "./payMongoConfig";
import {
  idsOverlap,
  lineAmounts,
  lineItemCentavos,
  money,
  paidPayment,
  pesosToCentavos,
  readWebhookCheckout,
  sameIdSet,
  settlementFromRecord,
  type PayMongoCheckoutRecord
} from "./payMongoStatus";

const CHECKOUT_TTL_MS = 50 * 60 * 1000;

export interface PayMongoCheckoutResult {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
}

export interface PayMongoSyncResult {
  status: "PAID" | "FAILED" | "PENDING";
  payment: PaymentAttributes;
}

type LoadedReservation = Reservation & {
  items?: Array<ReservationItem & { Costume?: Costume }>;
};

interface CheckoutLine {
  name: string;
  description: string;
  pesos: number;
}

export class PayMongoCheckoutService {
  constructor(
    private gateway: Pick<PayMongoClient, "createCheckout" | "retrieveCheckout" | "expireCheckout">,
    private paymentService: Pick<PaymentService, "approveCapturedPayment" | "rejectOpenPayment">,
    private notificationService: NotificationService,
    private config: PayMongoEnvironmentConfig,
    private refundService: Pick<RefundService, "refundUnusedPayment">
  ) {}

  async createCheckout(userId: number, body: CreatePayMongoCheckoutRequest): Promise<PayMongoCheckoutResult> {
    this.assertConfigured();
    const adjustmentId = this.parseAdjustmentId(body.reservationAdjustmentId);
    if (adjustmentId) {
      return this.createAdjustmentCheckout(userId, adjustmentId);
    }
    return this.createInitialCheckout(userId, this.parseReservationIds(body.reservationIds));
  }

  async syncByReference(userId: number, reference: string): Promise<PayMongoSyncResult> {
    this.assertConfigured();
    const payment = await Payment.findOne({
      where: { request_reference: reference, user_id: userId, provider: "PAYMONGO" }
    });
    if (!payment) {
      throw new HttpError("PayMongo payment not found", 404);
    }
    const status = await this.syncPayment(payment);
    const fresh = await Payment.findByPk(payment.id);
    return { status, payment: this.present(fresh || payment) };
  }

  async handleWebhook(payload: unknown): Promise<boolean> {
    this.assertConfigured();
    const located = readWebhookCheckout(payload);
    const payment = located.referenceNumber
      ? await Payment.findOne({ where: { request_reference: located.referenceNumber, provider: "PAYMONGO" } })
      : located.sessionId
        ? await Payment.findOne({ where: { paymongo_checkout_session_id: located.sessionId, provider: "PAYMONGO" } })
        : null;
    if (!payment) return false;
    await this.syncPayment(payment);
    return true;
  }

  /** Makes sure an open checkout can no longer take money. If it was just paid, the payment is recorded instead. */
  async closeCheckout(payment: Payment): Promise<void> {
    if (payment.paymongo_checkout_session_id && this.config.enabled) {
      if ((await this.syncPayment(payment)) !== "PENDING") return;
      try {
        await this.gateway.expireCheckout(payment.paymongo_checkout_session_id);
      } catch (error) {
        if ((await this.syncPayment(payment)) !== "PENDING") return;
        console.error("[PayMongo] Closing a checkout failed:", error instanceof Error ? error.message : error);
        throw new HttpError("We couldn't close your open payment page. Try again in a moment.", 502);
      }
    }
    await this.paymentService.rejectOpenPayment(payment.id, "The booking was cancelled before payment", { silent: true });
  }

  private assertConfigured() {
    if (!this.config.enabled) {
      throw new HttpError("PayMongo checkout is not configured", 503);
    }
  }

  private async createInitialCheckout(userId: number, reservationIds: number[]): Promise<PayMongoCheckoutResult> {
    const reservations = await this.loadReservations(userId, reservationIds);
    const existing = await this.findOpenPayments(userId);
    const reusable = this.reusableCheckout(existing, reservationIds);
    if (reusable) return reusable;

    await this.rejectStaleCheckouts(existing, reservationIds);
    this.assertNoBlockingPayment(existing, reservationIds);

    const amount = money(reservations.reduce((sum, reservation) => sum + amountDue(reservation), 0));
    const reference = newReference();
    const payment = await Payment.create({
      reservation_ids: reservationIds,
      user_id: userId,
      amount,
      status: "PENDING",
      payment_purpose: "INITIAL_RESERVATION",
      provider: "PAYMONGO",
      request_reference: reference,
      provider_status: "CHECKOUT_PENDING"
    });

    return this.openCheckout(payment, this.bookingLines(reservations), reference, "Costume rental");
  }

  private async createAdjustmentCheckout(userId: number, adjustmentId: number): Promise<PayMongoCheckoutResult> {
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
    this.assertPaidOnline(reservation);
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
      (payment) => payment.provider === "PAYMONGO" && payment.status === "PENDING" && this.isFresh(payment)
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
      if (payment.provider === "PAYMONGO" && payment.status === "PENDING") {
        await this.paymentService.rejectOpenPayment(payment.id, "PayMongo checkout session was replaced", { silent: true });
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
      provider: "PAYMONGO",
      request_reference: reference,
      provider_status: "CHECKOUT_PENDING"
    });

    const line = { name: "Supplemental charge", description: "Costume rental", pesos: amount };
    return this.openCheckout(payment, [line], reference, "Supplemental charge");
  }

  /** The deposit is its own line, so the renter sees which part comes back. */
  private bookingLines(reservations: LoadedReservation[]): CheckoutLine[] {
    return reservations.flatMap((reservation) => {
      const name = reservation.items?.[0]?.Costume?.name || `Booking #${reservation.id}`;
      const rental = { name, description: "Costume rental", pesos: Number(reservation.total_price) };
      const deposit = Number(reservation.deposit_amount ?? 0);
      return deposit > 0
        ? [rental, { name: `Deposit for ${name}`, description: "Comes back after the return", pesos: deposit }]
        : [rental];
    });
  }

  private async openCheckout(
    payment: Payment,
    lines: CheckoutLine[],
    reference: string,
    description: string
  ): Promise<PayMongoCheckoutResult> {
    const buyer = await User.findByPk(payment.user_id);
    const centavos = lineItemCentavos(lineAmounts(lines.map((line) => line.pesos)));

    try {
      const session = await this.gateway.createCheckout(this.checkoutInput(payment, lines, centavos, reference, description, buyer));

      payment.paymongo_checkout_session_id = session.checkoutId;
      payment.checkout_url = session.checkoutUrl;
      payment.provider_status = "AWAITING_PAYMENT";
      await payment.save();

      return {
        checkoutUrl: session.checkoutUrl,
        reference,
        paymentId: payment.id,
        resumed: false
      };
    } catch (error) {
      payment.status = "REJECTED";
      payment.provider_status = "CHECKOUT_FAILED";
      payment.notes = "PayMongo checkout could not be started";
      await payment.save();
      if (error instanceof HttpError) throw error;
      console.error("[PayMongo] Create checkout failed:", error instanceof Error ? error.message : error);
      throw new HttpError("PayMongo checkout could not be started. Try again in a moment.", 502);
    }
  }

  private checkoutInput(
    payment: Payment,
    lines: CheckoutLine[],
    centavos: number[],
    reference: string,
    description: string,
    buyer: User | null
  ): PayMongoCheckoutCreateInput {
    const name = (buyer?.name || "").trim();
    return {
      lineItems: lines.map((line, index) => ({
        name: clip(line.name, 100),
        amount: centavos[index],
        currency: "PHP",
        quantity: 1,
        description: line.description
      })),
      successUrl: this.returnUrl("success", reference),
      cancelUrl: this.returnUrl("cancel", reference),
      referenceNumber: reference,
      description,
      metadata: { paymentId: String(payment.id), purpose: "rental" },
      billing: name || buyer?.email ? { name: name || undefined, email: buyer?.email || undefined } : undefined
    };
  }

  private async syncPayment(payment: Payment): Promise<"PAID" | "FAILED" | "PENDING"> {
    if (payment.status === "APPROVED") return "PAID";
    if (payment.status === "REJECTED") return this.checkClosedPayment(payment);
    if (!payment.paymongo_checkout_session_id) return "PENDING";

    const retrieved = await this.gateway.retrieveCheckout(payment.paymongo_checkout_session_id);
    if (!this.referenceMatches(retrieved, payment)) {
      payment.provider_status = "REFERENCE_MISMATCH";
      await payment.save();
      return "PENDING";
    }

    const settlement = settlementFromRecord(retrieved);
    if (settlement === "PAID") {
      const paid = paidPayment(retrieved);
      const expected = pesosToCentavos(Number(payment.amount));
      if (!paid || paid.currency.toUpperCase() !== "PHP" || paid.amount !== expected) {
        payment.provider_status = "AMOUNT_MISMATCH";
        payment.notes = "PayMongo amount did not match the reservation total";
        await payment.save();
        console.error(
          `[PayMongo] Amount mismatch for payment ${payment.id}: expected ${expected} centavos, PayMongo reported ${paid?.amount ?? "none"} ${paid?.currency ?? ""}`
        );
        return "PENDING";
      }

      if (paid.id) payment.paymongo_payment_id = paid.id;
      payment.provider_status = "PAYMENT_SUCCESS";
      await payment.save();
      let result: Awaited<ReturnType<PaymentService["approveCapturedPayment"]>>;
      try {
        result = await this.paymentService.approveCapturedPayment(
          payment.id,
          paid.id ? `PayMongo payment ${paid.id}` : "Paid with PayMongo"
        );
      } catch (error) {
        if (!(error instanceof PaymentNoLongerNeededError)) throw error;
        await this.paymentService.rejectOpenPayment(payment.id, "The booking had already ended", { silent: true });
        await this.returnUnusedMoney(payment);
        return "FAILED";
      }
      if (!result.alreadySettled) {
        await this.notifyVendors(payment);
      }
      return "PAID";
    }

    if (settlement === "EXPIRED") {
      payment.provider_status = "EXPIRED";
      await payment.save();
      await this.paymentService.rejectOpenPayment(payment.id, "PayMongo checkout expired");
      return "FAILED";
    }

    payment.provider_status = "PENDING";
    await payment.save();
    return "PENDING";
  }

  /** Money can still arrive on a checkout page that was open when the booking ended. It must go back. */
  private async checkClosedPayment(payment: Payment): Promise<"FAILED"> {
    if (!payment.paymongo_checkout_session_id || payment.provider_status === "PAID_UNUSED") return "FAILED";
    const retrieved = await this.gateway.retrieveCheckout(payment.paymongo_checkout_session_id);
    const paid = this.referenceMatches(retrieved, payment) ? paidPayment(retrieved) : null;
    if (paid?.id && paid.amount === pesosToCentavos(Number(payment.amount))) {
      payment.paymongo_payment_id = paid.id;
      await this.returnUnusedMoney(payment);
    }
    return "FAILED";
  }

  private async returnUnusedMoney(payment: Payment): Promise<void> {
    await payment.save();
    await this.refundService.refundUnusedPayment(payment);
    payment.status = "REJECTED";
    payment.provider_status = "PAID_UNUSED";
    await payment.save();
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
      const items = (reservation as { items?: Array<{ Costume?: { owner_id?: number } }> }).items || [];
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
        payment.payment_purpose === "RESERVATION_ADJUSTMENT" ? "The extra fee is paid" : "A renter paid",
        payment.payment_purpose === "RESERVATION_ADJUSTMENT"
          ? `Booking ${label} is confirmed. Pack it in time.`
          : `PayMongo has the money for booking ${label}. Approve or decline it next.`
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
      this.assertPaidOnline(reservation);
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

  private assertPaidOnline(reservation: Reservation) {
    if (reservation.checkout_method === "RECEIPT") {
      throw new HttpError("This shop takes payments directly. Pay them, then upload your receipt.", 400);
    }
  }

  private async findOpenPayments(userId: number) {
    return Payment.findAll({
      where: { user_id: userId, status: { [Op.in]: ["PENDING", "APPROVED"] } }
    });
  }

  private reusableCheckout(payments: Payment[], reservationIds: number[]): PayMongoCheckoutResult | null {
    const match = payments.find(
      (payment) =>
        payment.provider === "PAYMONGO" &&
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

  private async rejectStaleCheckouts(payments: Payment[], reservationIds: number[]) {
    for (const payment of payments) {
      if (
        payment.provider === "PAYMONGO" &&
        payment.status === "PENDING" &&
        sameIdSet(payment.reservation_ids || [], reservationIds)
      ) {
        await this.paymentService.rejectOpenPayment(payment.id, "PayMongo checkout session was replaced", { silent: true });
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
    if (blocking.provider === "PAYMONGO" && blocking.status === "PENDING") {
      throw new HttpError(
        "A PayMongo checkout is already open for one or more of these reservations. Finish that checkout, or pay the same costumes together.",
        400
      );
    }
    throw new HttpError("Payment has already been submitted for one or more selected reservations", 400);
  }

  private isFresh(payment: Payment) {
    const created = new Date(payment.created_at).getTime();
    return Boolean(payment.checkout_url) && Number.isFinite(created) && Date.now() - created < CHECKOUT_TTL_MS;
  }

  private referenceMatches(record: PayMongoCheckoutRecord, payment: Payment) {
    if (!record.referenceNumber) {
      return Boolean(record.id) && record.id === payment.paymongo_checkout_session_id;
    }
    return record.referenceNumber === payment.request_reference;
  }

  private returnUrl(result: "success" | "cancel", reference: string) {
    const url = new URL("/payments/paymongo/return", this.config.frontendBaseUrl);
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

  private parseReservationIds(reservationIds: CreatePayMongoCheckoutRequest["reservationIds"]) {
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

  private parseAdjustmentId(value: CreatePayMongoCheckoutRequest["reservationAdjustmentId"]) {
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
