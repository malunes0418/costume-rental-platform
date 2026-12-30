import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({ LOCK: { UPDATE: "UPDATE" } }));
vi.mock("../../config/db", () => ({
  sequelize: { transaction: vi.fn(async (work: (t: typeof tx) => Promise<unknown>) => work(tx)) }
}));
vi.mock("../../models/Payment", () => ({ Payment: { findAll: vi.fn() } }));
vi.mock("../../models/Reservation", () => ({ Reservation: { findOne: vi.fn(), findByPk: vi.fn() } }));
vi.mock("../../models/ReservationAdjustment", () => ({ ReservationAdjustment: { update: vi.fn() } }));
vi.mock("../reservationOwner", () => ({ shopIdForReservation: vi.fn(async () => 7) }));

import { Payment } from "../../models/Payment";
import { Reservation } from "../../models/Reservation";
import { BookingCancellationService } from "./BookingCancellationService";

describe("BookingCancellationService", () => {
  const refunds = { planBookingRefunds: vi.fn(async () => [{ id: 1 }] as never), deliver: vi.fn(async () => undefined) };
  const checkouts = { closeCheckout: vi.fn() };
  const notifications = { create: vi.fn(async () => ({}) as never) };
  const service = new BookingCancellationService(refunds, checkouts, notifications);

  function booking(status: string, payments: Record<string, unknown>[] = []) {
    const row = { id: 55, user_id: 4, status, vendor_status: "NOT_REQUIRED", save: vi.fn(async () => undefined) };
    vi.mocked(Reservation.findByPk).mockResolvedValue(row as never);
    vi.mocked(Reservation.findOne).mockResolvedValue(row as never);
    const rows = payments.map((payment) => ({ reservation_ids: [55], payment_purpose: "INITIAL_RESERVATION", ...payment }));
    vi.mocked(Payment.findAll).mockResolvedValue(rows as never);
    return { row, rows };
  }

  beforeEach(() => vi.clearAllMocks());

  it("lets the renter cancel a paid booking the shop hasn't approved, and refunds it", async () => {
    const { row } = booking("PENDING_VENDOR_REVIEW", [{ provider: "PAYMONGO", status: "APPROVED" }]);
    await service.cancelByRenter(4, 55);
    expect(row.status).toBe("CANCELLED");
    expect(refunds.planBookingRefunds).toHaveBeenCalledWith(row, expect.objectContaining({ reason: "RENTER_CANCELLED" }), tx);
    expect(refunds.deliver).toHaveBeenCalledWith([{ id: 1 }]);
  });

  it("stops the renter cancelling once the shop has approved", async () => {
    booking("CONFIRMED", [{ provider: "PAYMONGO", status: "APPROVED" }]);
    await expect(service.cancelByRenter(4, 55)).rejects.toThrow("already approved");
    expect(refunds.deliver).not.toHaveBeenCalled();
  });

  it("waits for a receipt that is still being checked", async () => {
    booking("PENDING_PAYMENT", [{ provider: "MANUAL", status: "PENDING" }]);
    await expect(service.cancelByRenter(4, 55)).rejects.toThrow("still checking your receipt");
  });

  it("closes an open PayMongo page before cancelling", async () => {
    const { row, rows } = booking("PENDING_PAYMENT", [{ provider: "PAYMONGO", status: "PENDING" }]);
    checkouts.closeCheckout.mockImplementation(async () => {
      rows[0].status = "REJECTED";
    });
    await service.cancelByRenter(4, 55);
    expect(checkouts.closeCheckout).toHaveBeenCalledWith(rows[0]);
    expect(row.status).toBe("CANCELLED");
  });

  it("keeps the booking when the PayMongo page can't be closed", async () => {
    const { row } = booking("PENDING_PAYMENT", [{ provider: "PAYMONGO", status: "PENDING" }]);
    checkouts.closeCheckout.mockRejectedValue(new Error("Try again in a moment"));
    await expect(service.cancelByRenter(4, 55)).rejects.toThrow("Try again");
    expect(row.status).toBe("PENDING_PAYMENT");
  });

  it("lets only the owning shop decline, and only after payment", async () => {
    booking("PENDING_VENDOR_REVIEW", []);
    await expect(service.declineByShop(8, 55)).rejects.toThrow("unauthorized");
    await expect(service.declineByShop(7, 55)).rejects.toThrow("Initial payment must be verified");
  });

  it("lets admins cancel only before the costume is with the renter", async () => {
    booking("WITH_RENTER");
    await expect(service.cancelByAdmin(1, 55)).rejects.toThrow(/cannot move|before the costume/);
    const { row } = booking("CONFIRMED", [{ provider: "MANUAL", status: "PENDING" }]);
    await service.cancelByAdmin(1, 55);
    expect(row.status).toBe("CANCELLED");
  });
});
