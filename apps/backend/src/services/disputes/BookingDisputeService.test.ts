import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({ LOCK: { UPDATE: "UPDATE" } }));
vi.mock("../../config/db", () => ({
  sequelize: { transaction: vi.fn(async (work: (t: typeof tx) => Promise<unknown>) => work(tx)) }
}));
vi.mock("../../models/Dispute", () => ({ Dispute: { count: vi.fn(), create: vi.fn(), findByPk: vi.fn() } }));
vi.mock("../../models/DisputeMessage", () => ({ DisputeMessage: { create: vi.fn(async (row) => ({ id: 1, ...row })) } }));
vi.mock("../../models/Reservation", () => ({ Reservation: { findByPk: vi.fn() } }));
vi.mock("../../models/User", () => ({ User: {} }));
vi.mock("../../models/VendorProfile", () => ({ VendorProfile: {} }));
vi.mock("../AdminAuditService", () => ({ adminAuditService: { record: vi.fn(async () => ({})) } }));
vi.mock("../reservationOwner", () => ({ shopIdForReservation: vi.fn(async () => 7) }));

import { Dispute } from "../../models/Dispute";
import { DisputeMessage } from "../../models/DisputeMessage";
import { Reservation } from "../../models/Reservation";
import { BookingDisputeService } from "./BookingDisputeService";

describe("BookingDisputeService", () => {
  const refunds = {
    planDepositRefund: vi.fn(async () => [{ id: 1 }] as never),
    planRentalRefund: vi.fn(async () => [] as never),
    deliver: vi.fn(async () => undefined)
  };
  const notifications = { create: vi.fn(async () => ({}) as never), createForAdmin: vi.fn(async () => []) };
  const payouts = { syncEligibleEntries: vi.fn(async () => ({}) as never) };
  const service = new BookingDisputeService(refunds, notifications, payouts);

  function booking(status: string, dispute: Record<string, unknown> | null = { status: "OPEN" }) {
    const row = {
      id: 55,
      user_id: 4,
      status,
      vendor_status: "APPROVED_BY_VENDOR",
      total_price: "1740.00",
      deposit_amount: "500.00",
      deposit_status: "HELD",
      save: vi.fn(async () => undefined)
    };
    vi.mocked(Reservation.findByPk).mockResolvedValue(row as never);
    const problem = dispute && { id: 3, reservation_id: 55, update: vi.fn(async () => undefined), ...dispute };
    vi.mocked(Dispute.findByPk).mockResolvedValue(problem as never);
    return { row, problem };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Dispute.count).mockResolvedValue(0 as never);
    vi.mocked(Dispute.create).mockResolvedValue({ id: 3 } as never);
    vi.spyOn(service, "view").mockResolvedValue({ id: 3 } as never);
  });

  it("lets only the renter and the shop on the booking open a problem", async () => {
    booking("WITH_RENTER");
    await expect(service.open(99, 55, "It ripped")).rejects.toThrow("Reservation not found");
    await service.open(4, 55, "It ripped");
    expect(Dispute.create).toHaveBeenCalledWith(expect.objectContaining({ opened_by: 4, against_user_id: 7 }), expect.anything());
    await service.open(7, 55, "It ripped");
    expect(Dispute.create).toHaveBeenLastCalledWith(expect.objectContaining({ opened_by: 7, against_user_id: 4 }), expect.anything());
  });

  it("opens only between dispatch and the accepted return, one at a time, with a reason", async () => {
    for (const status of ["CONFIRMED", "COMPLETED"]) {
      booking(status);
      await expect(service.open(4, 55, "It ripped")).rejects.toThrow("report a problem from when");
    }
    booking("WITH_RENTER");
    await expect(service.open(4, 55, "  ")).rejects.toThrow("Tell us what's wrong");
    vi.mocked(Dispute.count).mockResolvedValue(1 as never);
    await expect(service.open(4, 55, "It ripped")).rejects.toThrow("an open problem");
  });

  it("keeps strangers out of the conversation and team notes away from both sides", async () => {
    booking("RETURNED");
    await expect(service.reply({ id: 99, role: "USER" }, 3, "Hi")).rejects.toThrow("Dispute not found");
    await service.reply({ id: 4, role: "USER" }, 3, "Hi", true);
    expect(DisputeMessage.create).toHaveBeenLastCalledWith(expect.objectContaining({ is_internal: false }));
    notifications.create.mockClear();
    await service.reply({ id: 1, role: "ADMIN" }, 3, "Looks like the renter", true);
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it("splits the deposit, closes the booking and tells both sides", async () => {
    const { row, problem } = booking("RETURNED");
    await service.decide(1, 3, { deposit_to_shop: 200, note: "The mark is new." });
    expect(refunds.planDepositRefund).toHaveBeenCalledWith(row, { reason: "DISPUTE_DECISION", actorId: 1, amount: 300 }, tx);
    expect(row.status).toBe("COMPLETED");
    expect(problem!.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "RESOLVED", deposit_to_shop: 200, rental_refund: 0 }),
      expect.anything()
    );
    expect(payouts.syncEligibleEntries).toHaveBeenCalled();
    expect(notifications.create.mock.calls.map(([id]: any[]) => id)).toEqual([4, 7]);
  });

  it("keeps the booking going when the renter still has the costume", async () => {
    const { row } = booking("WITH_RENTER");
    await service.decide(1, 3, { rental_refund: 300, note: "The wig was missing." });
    expect(refunds.planRentalRefund).toHaveBeenCalledWith(row, expect.objectContaining({ amount: 300 }), tx);
    expect(refunds.planDepositRefund).not.toHaveBeenCalled();
    expect(row.status).toBe("WITH_RENTER");
  });

  it("refuses decisions that can't be right", async () => {
    booking("RETURNED");
    await expect(service.decide(1, 3, {})).rejects.toThrow("Write what you decided");
    await expect(service.decide(1, 3, { note: "x", deposit_to_shop: 501 })).rejects.toThrow("can't be more than ₱500");
    await expect(service.decide(1, 3, { note: "x", rental_refund: -1 })).rejects.toThrow("zero or more");
    booking("WITH_RENTER");
    await expect(service.decide(1, 3, { note: "x", deposit_to_shop: 100 })).rejects.toThrow("when the booking ends");
    booking("DELIVERY_SCHEDULED");
    await expect(service.decide(1, 3, { note: "x", end_booking: true })).rejects.toThrow("cancel the booking");
    booking("RETURNED", { status: "RESOLVED" });
    await expect(service.decide(1, 3, { note: "x" })).rejects.toThrow("already been settled");
  });
});
