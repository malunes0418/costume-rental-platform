import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./NotificationService", () => ({
  NotificationService: class {
    create = vi.fn(async () => ({}));
  }
}));
vi.mock("./lalamove/LalamoveOrderService", () => ({
  LalamoveOrderService: class {
    getLalamoveSettings = vi.fn(async () => null);
    bookOutbound = vi.fn();
    bookReturn = vi.fn();
  }
}));
vi.mock("./PayoutService", () => ({
  PayoutService: class {
    syncEligibleEntries = vi.fn(async () => undefined);
  }
}));
vi.mock("../middleware/uploadMiddleware", () => ({
  uploadPublicPath: vi.fn(() => "/uploads/handoff/a.png")
}));
vi.mock("./reservationPaymentGuards", () => ({
  assertNoBlockingPaymentForRenterCancel: vi.fn(async () => undefined)
}));
vi.mock("../models/Reservation", () => ({
  Reservation: { findOne: vi.fn(), findByPk: vi.fn() }
}));
vi.mock("../models/ReservationFulfillment", () => ({
  ReservationFulfillment: { findOne: vi.fn() }
}));
vi.mock("../models/ReservationItem", () => ({
  ReservationItem: { findOne: vi.fn() }
}));
vi.mock("../models/Costume", () => ({ Costume: {} }));
vi.mock("../models/User", () => ({ User: {} }));
vi.mock("../models/VendorFulfillmentSettings", () => ({
  VendorFulfillmentSettings: { findOne: vi.fn() }
}));

import { Reservation } from "../models/Reservation";
import { ReservationFulfillment } from "../models/ReservationFulfillment";
import { ReservationItem } from "../models/ReservationItem";
import { HandoffService } from "./HandoffService";
import { assertNoBlockingPaymentForRenterCancel } from "./reservationPaymentGuards";

const proof = {
  path: "/tmp/a.png",
  originalname: "a.png",
  mimetype: "image/png"
} as Express.Multer.File;

function fulfillment() {
  return {
    id: 1,
    reservation_id: 55,
    outbound_method: "PICKUP",
    return_method: "PICKUP",
    outbound_fee: 0,
    return_fee: 0,
    outbound_dispatched_at: null,
    renter_received_at: null,
    return_initiated_at: null,
    vendor_return_received_at: null,
    save: vi.fn(async () => undefined)
  };
}

function reservationForVendor(status: string) {
  return {
    id: 55,
    user_id: 4,
    status,
    vendor_status: "APPROVED_BY_VENDOR",
    items: [{ Costume: { id: 10, name: "Elsa", owner_id: 7 } }],
    fulfillment: fulfillment(),
    save: vi.fn(async () => undefined)
  };
}

function reservationForRenter(status: string) {
  return {
    id: 55,
    user_id: 4,
    status,
    vendor_status: "APPROVED_BY_VENDOR",
    fulfillment: fulfillment(),
    save: vi.fn(async () => undefined)
  };
}

describe("HandoffService", () => {
  let service: HandoffService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ReservationItem.findOne).mockResolvedValue({
      Costume: { owner_id: 7 }
    } as never);
    service = new HandoffService();
  });

  it("dispatchReservation moves CONFIRMED to DELIVERY_SCHEDULED", async () => {
    const reservation = reservationForVendor("CONFIRMED");
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservation as never);
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue(fulfillment() as never);
    const result = await service.dispatchReservation(7, 55);
    expect(result.reservation.status).toBe("DELIVERY_SCHEDULED");
  });

  it("confirmRenterReceived moves DELIVERY_SCHEDULED to WITH_RENTER", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(reservationForRenter("DELIVERY_SCHEDULED") as never);
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue(fulfillment() as never);
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("DELIVERY_SCHEDULED") as never);
    const result = await service.confirmRenterReceived(4, 55, proof);
    expect(result.status).toBe("WITH_RENTER");
  });

  it("initiateReturn moves WITH_RENTER to RETURN_PENDING", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(reservationForRenter("WITH_RENTER") as never);
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue(fulfillment() as never);
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("WITH_RENTER") as never);
    const result = await service.initiateReturn(4, 55, proof);
    expect(result.reservation.status).toBe("RETURN_PENDING");
  });

  it("confirmVendorReturn moves RETURN_PENDING to RETURNED", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("RETURN_PENDING") as never);
    vi.mocked(ReservationFulfillment.findOne).mockResolvedValue(fulfillment() as never);
    const result = await service.confirmVendorReturn(7, 55, proof);
    expect(result.status).toBe("RETURNED");
  });

  it("completeReservation moves RETURNED to COMPLETED", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("RETURNED") as never);
    const result = await service.completeReservation(7, 55);
    expect(result.status).toBe("COMPLETED");
  });

  it("rejects dispatch from CART", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("CART") as never);
    await expect(service.dispatchReservation(7, 55)).rejects.toThrow(/cannot move from CART/);
  });

  it("cancels an unpaid PENDING_PAYMENT reservation", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(reservationForRenter("PENDING_PAYMENT") as never);
    vi.mocked(Reservation.findByPk).mockResolvedValue(reservationForVendor("PENDING_PAYMENT") as never);
    const result = await service.cancelReservationByRenter(4, 55);
    expect(result.status).toBe("CANCELLED");
    expect(assertNoBlockingPaymentForRenterCancel).toHaveBeenCalled();
  });

  it("refuses renter cancel from CONFIRMED", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(reservationForRenter("CONFIRMED") as never);
    await expect(service.cancelReservationByRenter(4, 55)).rejects.toThrow(
      "Only unpaid reservations can be cancelled by the renter"
    );
  });

  it("shows handoff photos to the renter, the shop and admins only", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      user_id: 4,
      items: [{ Costume: { owner_id: 7 } }],
      fulfillment: { renter_received_proof_url: "/uploads/proofs/1.jpg" }
    } as never);
    const open = (id: number, role = "USER") => service.getHandoffProofFileForViewer({ id, role }, 55, "renter_received");
    await expect(open(4)).resolves.toBe("/uploads/proofs/1.jpg");
    await expect(open(7)).resolves.toBe("/uploads/proofs/1.jpg");
    await expect(open(99, "ADMIN")).resolves.toBe("/uploads/proofs/1.jpg");
    await expect(open(99)).rejects.toThrow("Handoff proof not found");
  });
});
