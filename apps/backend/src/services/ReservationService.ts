import type { Request } from "express";
import type { Transaction } from "sequelize";
import { sequelize } from "../config/db";
import type {
  AddToCartRequest,
  AddCostumeToCartRequest,
  CheckoutRequest,
  ConfigureCartReservationRequest,
  CostumeAvailabilityQuery
} from "../dto";
import { deriveVendorReservationStatus } from "../domain/reservationLifecycle";
import { Reservation } from "../models/Reservation";
import { ReservationItem } from "../models/ReservationItem";
import { Costume } from "../models/Costume";
import { ReservationFulfillment } from "../models/ReservationFulfillment";
import { Payment } from "../models/Payment";
import { User } from "../models/User";
import { VendorProfile } from "../models/VendorProfile";
import { CostumeImage } from "../models/CostumeImage";
import { NotificationService } from "./NotificationService";
import { countDaysInclusive } from "../utils/dateUtils";
import { calculateReservationPrice } from "../utils/pricing";
import {
  addIsoDays,
  assertNotInPast,
  assertValidRentalRange,
  manilaToday,
  parseIsoDate,
  rentalWindowForWearDate
} from "../utils/rentalDates";
import { loadBookedByDay, peakBooked } from "./costumeAvailability";
import { FulfillmentService } from "./FulfillmentService";
import { checkoutMethodForShop, depositDue, effectiveCheckoutMethod } from "./checkoutTerms";
import { bookingCancellationService } from "./refunds/bookingCancellationSingleton";
import { presentRefundForParticipants } from "./refunds/RefundService";
import { HandoffService } from "./HandoffService";
import { presentFulfillmentHandoffProofs } from "../domain/handoffProofs";

const MAX_CALENDAR_DAYS = 366;

type CartConfiguration = Omit<ConfigureCartReservationRequest, "fulfillment"> & {
  fulfillment: ConfigureCartReservationRequest["fulfillment"] | null;
};

export class ReservationService {
  private notificationService = new NotificationService();
  private fulfillmentService = new FulfillmentService();
  private handoffService = new HandoffService();

  private normalizeReservationQuantity(quantity: unknown) {
    const parsed = Number(quantity);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return 1;
    }

    return parsed;
  }

  private assertBookableCostume(costume: Costume | null): asserts costume is Costume {
    if (!costume || !costume.is_active || costume.status !== "ACTIVE") {
      throw new Error("Costume is not available for booking");
    }
  }

  private async loadReservationWithItems(reservationId: number) {
    const reservation = await Reservation.findByPk(reservationId, {
      include: [
        {
          model: ReservationItem,
          as: "items",
          include: [
            {
              model: Costume,
              include: [
                CostumeImage,
                {
                  association: "owner",
                  attributes: ["id", "name"],
                  include: [{ model: VendorProfile, attributes: ["business_name", "checkout_method"] }]
                }
              ]
            }
          ]
        },
        { association: "fulfillment" },
        { association: "adjustments" }
      ]
    });
    if (!reservation) {
      return null;
    }
    const json = reservation.toJSON();
    return {
      ...json,
      fulfillment: presentFulfillmentHandoffProofs(reservation.id, json.fulfillment)
    };
  }

  private buyerLabel(user?: User | null) {
    if (!user) return "A renter";
    return user.name || user.email || `User #${user.id}`;
  }

  async availabilityForCostumeRoute(params: Request["params"], query: Request["query"]) {
    const { startDate, endDate } = query as Partial<CostumeAvailabilityQuery>;
    const from = parseIsoDate(startDate, "startDate");
    const to = parseIsoDate(endDate, "endDate");
    assertValidRentalRange(new Date(from), new Date(to));
    const costume = await Costume.findByPk(Number(params.id), { attributes: ["id", "stock", "is_active", "status"] });
    this.assertBookableCostume(costume);
    const left = Math.max(0, costume.stock - peakBooked(await loadBookedByDay(costume.id, from, to)));
    return { available: left > 0, left };
  }

  /** Days on which every copy is taken. It never says who booked them. */
  async bookedDaysForCostumeRoute(params: Request["params"], query: Request["query"]) {
    const from = query.from === undefined ? manilaToday() : parseIsoDate(query.from, "from");
    const latest = addIsoDays(from, MAX_CALENDAR_DAYS);
    const requested = query.to === undefined ? addIsoDays(from, 180) : parseIsoDate(query.to, "to");
    const to = requested > latest ? latest : requested;
    assertValidRentalRange(new Date(from), new Date(to));
    const costume = await Costume.findByPk(Number(params.id), { attributes: ["id", "stock", "is_active", "status"] });
    this.assertBookableCostume(costume);
    const booked = await loadBookedByDay(costume.id, from, to);
    return { from, to, days: [...booked].filter(([, count]) => count >= costume.stock).map(([day]) => day) };
  }

  /** Locks the costume, so two renters can't both take the last copy. */
  private async assertAvailable(
    costumeId: number,
    startDate: string,
    endDate: string,
    quantity: number,
    transaction: Transaction
  ) {
    const costume = await Costume.findByPk(costumeId, { transaction, lock: transaction.LOCK.UPDATE });
    this.assertBookableCostume(costume);
    const booked = await loadBookedByDay(costumeId, startDate, endDate, transaction);
    if (costume.stock - peakBooked(booked) < quantity) {
      throw new Error("Insufficient availability for selected dates");
    }
  }

  async validateAvailability(costumeId: number, startDate: string, endDate: string, quantity: number) {
    assertValidRentalRange(new Date(startDate), new Date(endDate));
    await sequelize.transaction((transaction) =>
      this.assertAvailable(costumeId, startDate, endDate, quantity, transaction)
    );
  }

  private costumePricingConfig(costume: Costume) {
    return {
      pricing_mode: costume.pricing_mode,
      base_price_per_day: costume.base_price_per_day,
      package_price: costume.package_price,
      package_included_days: costume.package_included_days,
      package_unused_day_discount: costume.package_unused_day_discount,
      package_extra_day_charge: costume.package_extra_day_charge
    };
  }

  private snapshotPricingForCostume(costume: Costume, quantity: number) {
    const placeholderDays =
      costume.pricing_mode === "PACKAGE"
        ? Math.max(1, Number(costume.package_included_days) || 1)
        : 1;
    return calculateReservationPrice(this.costumePricingConfig(costume), placeholderDays, quantity);
  }

  private async findCartReservationForCostume(userId: number, costumeId: number) {
    return Reservation.findOne({
      where: { user_id: userId, status: "CART" },
      include: [
        {
          model: ReservationItem,
          as: "items",
          where: { costume_id: costumeId },
          required: true
        }
      ]
    });
  }

  private async applyCartConfiguration(
    userId: number,
    reservation: Reservation,
    item: ReservationItem,
    costume: Costume,
    body: CartConfiguration
  ) {
    const startDate = parseIsoDate(body.startDate, "startDate");
    const endDate = parseIsoDate(body.endDate, "endDate");
    assertNotInPast(startDate);
    await this.validateAvailability(costume.id, startDate, endDate, item.quantity);
    const days = countDaysInclusive(new Date(startDate), new Date(endDate));
    const pricing = calculateReservationPrice(this.costumePricingConfig(costume), days, item.quantity);
    const preparedFulfillment = body.fulfillment
      ? await this.fulfillmentService.prepareReservationFulfillment({
          userId,
          costume,
          startDate,
          endDate,
          selection: body.fulfillment
        })
      : null;

    reservation.start_date = startDate;
    reservation.end_date = endDate;
    reservation.total_price =
      pricing.subtotal +
      Number(preparedFulfillment?.outbound_fee ?? 0) +
      Number(preparedFulfillment?.return_fee ?? 0);
    await reservation.save();

    item.price_per_day = pricing.pricePerDaySnapshot;
    item.pricing_mode = pricing.pricingMode;
    item.package_base_price = pricing.packageBasePrice;
    item.package_included_days = pricing.packageIncludedDays;
    item.package_unused_day_discount = pricing.packageUnusedDayDiscount;
    item.package_extra_day_charge = pricing.packageExtraDayCharge;
    item.subtotal = pricing.subtotal;
    await item.save();

    if (preparedFulfillment) {
      await this.fulfillmentService.upsertReservationFulfillment(reservation.id, preparedFulfillment);
    } else {
      // Handoff times belong to the old dates, so they can't be kept.
      await ReservationFulfillment.destroy({ where: { reservation_id: reservation.id } });
    }
  }

  private async datedConfiguration(
    userId: number,
    costume: Costume,
    body: AddCostumeToCartRequest
  ): Promise<CartConfiguration | null> {
    if (!body.wearDate) return null;
    const window = rentalWindowForWearDate(
      parseIsoDate(body.wearDate, "Wear date"),
      body.lastWearDate ? parseIsoDate(body.lastWearDate, "Last wear date") : undefined
    );
    const fulfillment = body.fulfillment ?? (await this.fulfillmentService.suggestSelection(userId, costume));
    return { ...window, fulfillment };
  }

  async addCostumeToCart(userId: number, body: AddCostumeToCartRequest) {
    const costumeIdNum = Number(body.costumeId);
    const qty = this.normalizeReservationQuantity(body.quantity);
    const costume = await Costume.findByPk(costumeIdNum);
    this.assertBookableCostume(costume);
    if (costume.owner_id === userId) {
      throw new Error("You cannot add your own costume to your cart");
    }

    const configuration = await this.datedConfiguration(userId, costume, body);
    if (configuration) {
      // Checked before anything is saved, so a taken date never leaves an empty cart row.
      assertNotInPast(configuration.startDate);
      await this.validateAvailability(costume.id, configuration.startDate, configuration.endDate, qty);
    }

    const existingReservation = await this.findCartReservationForCostume(userId, costumeIdNum);
    if (existingReservation) {
      const existingItem = ((existingReservation as any).items || [])[0] as ReservationItem | undefined;
      if (!existingItem) {
        throw new Error("Reservation item not found");
      }
      if (configuration) {
        await this.applyCartConfiguration(userId, existingReservation, existingItem, costume, configuration);
      }
      const hydratedReservation = await this.loadReservationWithItems(existingReservation.id);
      if (!hydratedReservation) {
        throw new Error("Reservation not found after update");
      }
      return { reservation: hydratedReservation, item: existingItem, alreadyInCart: true as const };
    }

    const pricing = this.snapshotPricingForCostume(costume, qty);
    const reservation = await Reservation.create({
      user_id: userId,
      status: "CART",
      vendor_status: "NOT_REQUIRED",
      start_date: null,
      end_date: null,
      total_price: 0,
      currency: "PHP"
    });

    const item = await ReservationItem.create({
      reservation_id: reservation.id,
      costume_id: costumeIdNum,
      quantity: qty,
      price_per_day: pricing.pricePerDaySnapshot,
      pricing_mode: pricing.pricingMode,
      package_base_price: pricing.packageBasePrice,
      package_included_days: pricing.packageIncludedDays,
      package_unused_day_discount: pricing.packageUnusedDayDiscount,
      package_extra_day_charge: pricing.packageExtraDayCharge,
      subtotal: 0
    });

    if (configuration) {
      await this.applyCartConfiguration(userId, reservation, item, costume, configuration);
    }

    const hydratedReservation = await this.loadReservationWithItems(reservation.id);
    if (!hydratedReservation) {
      throw new Error("Reservation not found after update");
    }

    return { reservation: hydratedReservation, item, alreadyInCart: false as const };
  }

  async configureCartReservation(
    userId: number,
    reservationId: number,
    body: ConfigureCartReservationRequest
  ) {
    const reservation = await Reservation.findOne({
      where: { id: Number(reservationId), user_id: userId, status: "CART" },
      include: [{ model: ReservationItem, as: "items" }]
    });
    if (!reservation) {
      throw new Error("Reservation not found");
    }

    const item = ((reservation as any).items || [])[0] as ReservationItem | undefined;
    if (!item) {
      throw new Error("Reservation item not found");
    }

    const costume = await Costume.findByPk(item.costume_id);
    this.assertBookableCostume(costume);

    if (!body.fulfillment) {
      throw new Error("Fulfillment selection is required");
    }
    await this.applyCartConfiguration(userId, reservation, item, costume, body);

    const hydratedReservation = await this.loadReservationWithItems(reservation.id);
    if (!hydratedReservation) {
      throw new Error("Reservation not found after update");
    }

    return { reservation: hydratedReservation, item };
  }

  async addToCart(userId: number, body: AddToCartRequest) {
    const costumeIdNum = Number(body.costumeId);
    const qty = this.normalizeReservationQuantity(body.quantity);
    const costume = await Costume.findByPk(costumeIdNum);
    this.assertBookableCostume(costume);
    if (costume.owner_id === userId) {
      throw new Error("You cannot add your own costume to your cart");
    }

    let reservation = await this.findCartReservationForCostume(userId, costumeIdNum);
    let item: ReservationItem;

    if (!reservation) {
      const created = await this.addCostumeToCart(userId, { costumeId: costumeIdNum, quantity: qty });
      reservation = await Reservation.findByPk(created.reservation.id, {
        include: [{ model: ReservationItem, as: "items" }]
      });
      if (!reservation) {
        throw new Error("Reservation not found after update");
      }
      item = created.item;
    } else {
      item = ((reservation as any).items || [])[0] as ReservationItem;
      if (!item) {
        throw new Error("Reservation item not found");
      }
      if (item.quantity !== qty) {
        item.quantity = qty;
        await item.save();
      }
    }

    await this.applyCartConfiguration(userId, reservation, item, costume, {
      startDate: body.startDate,
      endDate: body.endDate,
      fulfillment: body.fulfillment
    });

    const hydratedReservation = await this.loadReservationWithItems(reservation.id);
    if (!hydratedReservation) {
      throw new Error("Reservation not found after update");
    }

    return { reservation: hydratedReservation, item };
  }

  async checkout(userId: number, body: CheckoutRequest) {
    const { reservationId } = body;
    const buyer = await User.findByPk(userId);
    const reservation = await sequelize.transaction(async (transaction) => {
      const found = await Reservation.findOne({
        where: { id: Number(reservationId), user_id: userId },
        include: [
          { model: ReservationItem, as: "items", include: [Costume] },
          { association: "fulfillment" }
        ],
        transaction,
        lock: { level: transaction.LOCK.UPDATE, of: Reservation }
      });
      if (!found) {
        throw new Error("Reservation not found");
      }
      if (found.status !== "CART") {
        throw new Error("Reservation not in cart status");
      }
      if (!(found as any).fulfillment) {
        throw new Error("Fulfillment selection is required before checkout");
      }
      if (!found.start_date || !found.end_date) {
        throw new Error("Rental dates are required before checkout");
      }
      assertNotInPast(found.start_date);

      const items = [...((found as any).items as ReservationItem[])].sort((a, b) => a.costume_id - b.costume_id);
      for (const item of items) {
        await this.assertAvailable(item.costume_id, found.start_date, found.end_date, item.quantity, transaction);
      }
      const shopId = Number((items[0] as ReservationItem & { Costume?: Costume }).Costume?.owner_id);
      found.checkout_method = await checkoutMethodForShop(shopId);
      found.deposit_amount = await depositDue(items);
      found.status = "PENDING_PAYMENT";
      found.vendor_status = deriveVendorReservationStatus("PENDING_PAYMENT", found.vendor_status);
      await found.save({ transaction });
      return found;
    });

    const reservationItems = (reservation as any).items as Array<ReservationItem & { Costume?: Costume }>;
    const firstCostume = reservationItems?.[0]?.Costume;
    if (firstCostume?.owner_id) {
      await this.notificationService.create(
        Number(firstCostume.owner_id),
        "RESERVATION_CHECKED_OUT",
        "Reservation checked out",
        `${this.buyerLabel(buyer)} checked out ${firstCostume.name} and is preparing payment for reservation #${reservation.id}.`
      );
    }

    return reservation;
  }

  async listUserReservations(userId: number) {
    const reservations = await Reservation.findAll({
      where: { user_id: userId },
      include: [
        {
          model: ReservationItem,
          as: "items",
          include: [
            {
              model: Costume,
              include: [
                CostumeImage,
                {
                  association: "owner",
                  attributes: ["id", "name"],
                  include: [{ model: VendorProfile, attributes: ["business_name", "checkout_method"] }]
                }
              ]
            }
          ]
        },
        { association: "fulfillment" },
        { association: "adjustments" },
        { association: "refunds" },
        { association: "disputes", attributes: ["id", "status", "opened_by", "created_at", "decided_at"] }
      ],
      order: [["created_at", "DESC"]]
    });

    return Promise.all(reservations.map(async (reservation) => {
      const json = reservation.toJSON() as any;
      return {
        ...json,
        // Cart rows show what checkout will copy onto the booking.
        ...(reservation.status === "CART"
          ? {
              checkout_method: effectiveCheckoutMethod(json.items?.[0]?.Costume?.owner?.VendorProfile?.checkout_method),
              deposit_amount: await depositDue(json.items ?? [])
            }
          : {}),
        refunds: (json.refunds ?? []).map(presentRefundForParticipants),
        fulfillment: presentFulfillmentHandoffProofs(reservation.id, json.fulfillment)
      };
    }));
  }

  async removeReservation(userId: number, reservationId: number) {
    const reservation = await Reservation.findOne({
      where: { id: reservationId, user_id: userId }
    });

    if (!reservation) {
      throw new Error("Reservation not found");
    }

    if (!["CART", "PENDING_PAYMENT"].includes(reservation.status)) {
      throw new Error("Only cart or unpaid reservations can be removed");
    }

    const payments = await Payment.findAll({ where: { user_id: userId } });
    const linkedPayment = payments.find(
      (payment) =>
        Array.isArray(payment.reservation_ids) &&
        payment.reservation_ids.some((id) => Number(id) === Number(reservation.id)) &&
        payment.status !== "REJECTED"
    );

    if (linkedPayment) {
      throw new Error("This reservation already has submitted payment proof and can no longer be removed");
    }

    await ReservationItem.destroy({ where: { reservation_id: reservation.id } });
    await reservation.destroy();

    return { success: true as const };
  }

  async confirmReceived(userId: number, reservationId: number, file?: Express.Multer.File) {
    const reservation = await this.handoffService.confirmRenterReceived(userId, reservationId, file);
    return this.loadReservationWithItems(reservation.id);
  }

  async initiateReturn(userId: number, reservationId: number, file?: Express.Multer.File) {
    const { reservation, delivery_order } = await this.handoffService.initiateReturn(userId, reservationId, file);
    const loaded = await this.loadReservationWithItems(reservation.id);
    return { reservation: loaded, delivery_order };
  }

  async cancelReservation(userId: number, reservationId: number) {
    await bookingCancellationService.cancelByRenter(userId, reservationId);
    return this.loadReservationWithItems(reservationId);
  }

  async getHandoffProofFileForViewer(viewer: { id: number; role: string }, reservationId: number, type: string) {
    return this.handoffService.getHandoffProofFileForViewer(viewer, reservationId, type);
  }
}
