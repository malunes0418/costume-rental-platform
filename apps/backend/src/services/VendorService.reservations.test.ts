import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./NotificationService", () => ({
  NotificationService: class {
    create = vi.fn(async () => ({}));
  }
}));
vi.mock("./FulfillmentService", () => ({
  FulfillmentService: class {}
}));
vi.mock("./HandoffService", () => ({
  HandoffService: class {}
}));
vi.mock("./conversationServiceSingleton", () => ({
  conversationService: { open: vi.fn(), listMessages: vi.fn() }
}));
vi.mock("./reservationPaymentGuards", () => ({
  assertInitialPaymentApprovedForVendorReview: vi.fn(async () => undefined)
}));
vi.mock("../models/Costume", () => ({ Costume: {} }));
vi.mock("../models/Payment", () => ({ Payment: { findAll: vi.fn(async () => []) } }));
vi.mock("../models/Reservation", () => ({
  Reservation: { findByPk: vi.fn(), findAll: vi.fn(async () => []) }
}));
vi.mock("../models/ReservationAdjustment", () => ({
  ReservationAdjustment: { findOne: vi.fn(), create: vi.fn() }
}));
vi.mock("../models/ReservationFulfillment", () => ({
  ReservationFulfillment: { findOne: vi.fn() }
}));
vi.mock("../models/ReservationItem", () => ({ ReservationItem: {} }));
vi.mock("../models/User", () => ({ User: {} }));
vi.mock("../models/VendorProfile", () => ({ VendorProfile: {} }));
vi.mock("../models/VendorPaymentMethod", () => ({ VendorPaymentMethod: {} }));

import { Reservation } from "../models/Reservation";
import { ReservationAdjustment } from "../models/ReservationAdjustment";
import { ReservationFulfillment } from "../models/ReservationFulfillment";
import { VendorService } from "./VendorService";
import { assertInitialPaymentApprovedForVendorReview } from "./reservationPaymentGuards";

function vendorReservation(status: string) {
  return {
    id: 55,
    user_id: 4,
    status,
    vendor_status: "PENDING_VENDOR_REVIEW",
    items: [{ Costume: { id: 10, name: "Elsa", owner_id: 7 } }],
    save: vi.fn(async () => undefined)
  };
}

describe("VendorService reservation review", () => {
  let service: VendorService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new VendorService();
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue(null);
  });

  it("approveReservation moves PENDING_VENDOR_REVIEW to CONFIRMED", async () => {
    const reservation = vendorReservation("PENDING_VENDOR_REVIEW");
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservation as never);
    const result = await service.updateReservationStatus(7, 55, "CONFIRMED");
    expect((result as { status: string }).status).toBe("CONFIRMED");
    expect(assertInitialPaymentApprovedForVendorReview).toHaveBeenCalled();
  });

  it("rejectReservation moves PENDING_VENDOR_REVIEW to REJECTED_BY_VENDOR", async () => {
    const reservation = vendorReservation("PENDING_VENDOR_REVIEW");
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservation as never);
    const result = await service.updateReservationStatus(7, 55, "REJECTED_BY_VENDOR");
    expect((result as { status: string }).status).toBe("REJECTED_BY_VENDOR");
  });

  it("requestReservationSurcharge moves PENDING_VENDOR_REVIEW to AWAITING_SURCHARGE_PAYMENT", async () => {
    const reservation = vendorReservation("PENDING_VENDOR_REVIEW");
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservation as never);
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue({
      outbound_method: "DELIVERY",
      return_method: "PICKUP",
      vendor_approval_status: "PENDING",
      vendor_approval_note: null,
      outside_service_area: false,
      save: vi.fn(async () => undefined)
    } as never);
    vi.mocked(ReservationAdjustment.findOne).mockResolvedValue(null);
    vi.mocked(ReservationAdjustment.create).mockResolvedValue({ id: 1 } as never);

    const result = await service.requestReservationSurcharge(7, 55, {
      amount: 250,
      note: "Outside Metro Manila"
    });
    expect((result as { status: string }).status).toBe("AWAITING_SURCHARGE_PAYMENT");
  });

  it("refuses approve from CART", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(vendorReservation("CART") as never);
    await expect(service.updateReservationStatus(7, 55, "CONFIRMED")).rejects.toThrow(
      /cannot move from CART/
    );
  });

  it("refuses approve from PENDING_PAYMENT", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(
      vendorReservation("PENDING_PAYMENT") as never
    );
    await expect(service.updateReservationStatus(7, 55, "CONFIRMED")).rejects.toThrow(
      /cannot move from PENDING_PAYMENT/
    );
  });
});
