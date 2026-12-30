import type { Transaction } from "sequelize";
import { sequelize } from "../../config/db";
import {
  assertReservationTransition,
  deriveVendorReservationStatus,
  isPreWithRenterStatus,
  type ReservationStatus
} from "../../domain/reservationLifecycle";
import { Payment } from "../../models/Payment";
import type { Refund, RefundReason } from "../../models/Refund";
import { Reservation } from "../../models/Reservation";
import { ReservationAdjustment } from "../../models/ReservationAdjustment";
import type { NotificationService } from "../NotificationService";
import type { PayMongoCheckoutService } from "../paymongo/PayMongoCheckoutService";
import { idsOverlap } from "../paymongo/payMongoStatus";
import { shopIdForReservation } from "../reservationOwner";
import type { RefundService } from "./RefundService";

/** A renter can cancel by themselves until the shop approves. */
export const RENTER_CAN_CANCEL: ReservationStatus[] = [
  "PENDING_PAYMENT",
  "PENDING_VENDOR_REVIEW",
  "AWAITING_SURCHARGE_PAYMENT"
];

interface EndBookingInput {
  reservationId: number;
  to: "CANCELLED" | "REJECTED_BY_VENDOR";
  reason: RefundReason;
  actorId: number;
  /** Runs against the locked booking, before anything changes. */
  check: (reservation: Reservation, payments: Payment[]) => void;
  includeUncheckedReceipts?: boolean;
}

/** The one place a booking ends early, so its money always goes back. */
export class BookingCancellationService {
  constructor(
    private refunds: Pick<RefundService, "planBookingRefunds" | "deliver">,
    private checkouts: Pick<PayMongoCheckoutService, "closeCheckout">,
    private notifications: Pick<NotificationService, "create">
  ) {}

  async cancelByRenter(userId: number, reservationId: number) {
    const owned = await Reservation.findOne({ where: { id: reservationId, user_id: userId }, attributes: ["id"] });
    if (!owned) throw new Error("Reservation not found");

    const result = await this.endBooking({
      reservationId,
      to: "CANCELLED",
      reason: "RENTER_CANCELLED",
      actorId: userId,
      check: (reservation, payments) => {
        if (!RENTER_CAN_CANCEL.includes(reservation.status)) {
          throw new Error("The shop has already approved this booking. Message them if you need to cancel.");
        }
        if (payments.some((payment) => payment.provider === "MANUAL" && payment.status === "PENDING")) {
          throw new Error("The shop is still checking your receipt. You can cancel once they've checked it.");
        }
      }
    });
    const shopId = await shopIdForReservation(reservationId);
    if (shopId) {
      await this.notifications.create(
        shopId,
        "RESERVATION_CANCELLED",
        "Reservation cancelled",
        `Reservation #${reservationId} was cancelled by the renter. The dates are free again.`
      );
    }
    return result;
  }

  async declineByShop(shopId: number, reservationId: number) {
    if ((await shopIdForReservation(reservationId)) !== Number(shopId)) {
      throw new Error("Reservation not found or unauthorized");
    }
    return this.endBooking({
      reservationId,
      to: "REJECTED_BY_VENDOR",
      reason: "SHOP_DECLINED",
      actorId: shopId,
      check: (_reservation, payments) => {
        if (!payments.some((payment) => payment.status === "APPROVED" && payment.payment_purpose === "INITIAL_RESERVATION")) {
          throw new Error("Initial payment must be verified before vendor review");
        }
      }
    });
  }

  async cancelByAdmin(actorId: number, reservationId: number) {
    return this.endBooking({
      reservationId,
      to: "CANCELLED",
      reason: "ADMIN_CANCELLED",
      actorId,
      includeUncheckedReceipts: true,
      check: (reservation) => {
        if (!isPreWithRenterStatus(reservation.status)) {
          throw new Error("Admin can only cancel reservations before the costume is with the renter");
        }
      }
    });
  }

  private async endBooking(input: EndBookingInput): Promise<{ reservation: Reservation; refunds: Refund[] }> {
    await this.closeOpenCheckouts(input.reservationId);

    const result = await sequelize.transaction(async (transaction) => {
      const reservation = await Reservation.findByPk(input.reservationId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!reservation) throw new Error("Reservation not found");
      const payments = await this.paymentsFor(reservation, transaction);
      if (payments.some((payment) => payment.provider === "PAYMONGO" && payment.status === "PENDING")) {
        throw new Error("A payment for this booking has just started. Try again in a moment.");
      }
      assertReservationTransition(reservation.status, input.to, "Reservation");
      input.check(reservation, payments);

      reservation.status = input.to;
      reservation.vendor_status = deriveVendorReservationStatus(input.to, reservation.vendor_status);
      await reservation.save({ transaction });
      await ReservationAdjustment.update(
        { status: "WAIVED" },
        { where: { reservation_id: reservation.id, status: "PENDING" }, transaction }
      );
      const refunds = await this.refunds.planBookingRefunds(reservation, input, transaction);
      return { reservation, refunds };
    });

    await this.refunds.deliver(result.refunds);
    return result;
  }

  /** An open PayMongo page could still take money, so close it or find out it has just been paid. */
  private async closeOpenCheckouts(reservationId: number) {
    const reservation = await Reservation.findByPk(reservationId);
    if (!reservation) return;
    for (const payment of await this.paymentsFor(reservation)) {
      if (payment.provider === "PAYMONGO" && payment.status === "PENDING") {
        await this.checkouts.closeCheckout(payment);
      }
    }
  }

  private async paymentsFor(reservation: Reservation, transaction?: Transaction) {
    const payments = await Payment.findAll({ where: { user_id: reservation.user_id }, transaction });
    return payments.filter((payment) => idsOverlap(payment.reservation_ids || [], [reservation.id]));
  }
}
