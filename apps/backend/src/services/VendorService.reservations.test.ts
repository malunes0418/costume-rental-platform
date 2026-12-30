import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./PlatformSettingsService", () => ({ platformSettingsService: { getFeeRate: vi.fn(async () => 0.1) } }));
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
const lockTx = vi.hoisted(() => ({ LOCK: { UPDATE: "UPDATE" } }));
vi.mock("../config/db", () => ({
  sequelize: { transaction: vi.fn(async (work: (t: typeof lockTx) => Promise<unknown>) => work(lockTx)) }
}));
vi.mock("./refunds/bookingCancellationSingleton", () => ({
  bookingCancellationService: { declineByShop: vi.fn() }
}));
vi.mock("./refunds/RefundService", () => ({ presentRefundForParticipants: vi.fn((refund) => refund) }));
vi.mock("../models/CostumeImage", () => ({ CostumeImage: {} }));
vi.mock("../models/VendorFulfillmentSettings", () => ({ VendorFulfillmentSettings: {} }));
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
import { bookingCancellationService } from "./refunds/bookingCancellationSingleton";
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
    const result = await service.approveReservation(7, 55);
    expect((result as { status: string }).status).toBe("CONFIRMED");
    expect(assertInitialPaymentApprovedForVendorReview).toHaveBeenCalled();
  });

  it("declineReservation ends the booking through the refund path", async () => {
    const reservation = vendorReservation("REJECTED_BY_VENDOR");
    vi.mocked(bookingCancellationService.declineByShop).mockResolvedValue({ reservation, refunds: [] } as never);
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservation as never);
    const result = await service.declineReservation(7, 55);
    expect(bookingCancellationService.declineByShop).toHaveBeenCalledWith(7, 55);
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
    await expect(service.approveReservation(7, 55)).rejects.toThrow(
      /cannot move from CART/
    );
  });

  it("refuses approve from PENDING_PAYMENT", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(
      vendorReservation("PENDING_PAYMENT") as never
    );
    await expect(service.approveReservation(7, 55)).rejects.toThrow(
      /cannot move from PENDING_PAYMENT/
    );
  });
});
