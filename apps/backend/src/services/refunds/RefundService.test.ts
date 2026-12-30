import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({ LOCK: { UPDATE: "UPDATE" } }));
const store = vi.hoisted(() => ({ refunds: [] as any[], payments: [] as any[], reservations: [] as any[] }));

vi.mock("../../config/db", () => ({
  sequelize: { transaction: vi.fn(async (work: (t: typeof tx) => Promise<unknown>) => work(tx)) }
}));
vi.mock("../../models/User", () => ({ User: { findByPk: vi.fn(async () => ({ name: "Theo" })) } }));
vi.mock("../reservationOwner", () => ({ shopIdForReservation: vi.fn(async () => 7) }));
vi.mock("../../models/Payment", () => ({
  Payment: {
    findAll: vi.fn(async () => store.payments),
    findByPk: vi.fn(async (id: number) => store.payments.find((row) => row.id === id) ?? null)
  }
}));
vi.mock("../../models/Reservation", () => ({
  Reservation: { findByPk: vi.fn(async (id: number) => store.reservations.find((row) => row.id === id) ?? null) }
}));
vi.mock("../../models/Refund", () => {
  class Refund {
    static findByPk = vi.fn(async (id: number) => store.refunds.find((row) => row.id === id) ?? null);
    static findAll = vi.fn(async ({ where }: any) =>
      store.refunds.filter((row) => where?.payment_id === undefined || row.payment_id === where.payment_id)
    );
    static count = vi.fn(async () => 0);
    static create = vi.fn(async (values: any) => {
      const row: any = Object.assign(new Refund(), {
        id: store.refunds.length + 1,
        status: "PENDING",
        provider_refund_id: null,
        attempted_at: null,
        ...values
      });
      row.payment = store.payments.find((payment) => payment.id === row.payment_id);
      store.refunds.push(row);
      return row;
    });
    static update = vi.fn(async (values: any, { where }: any) => {
      const row = store.refunds.find((candidate) => candidate.id === where.id);
      const allowed = typeof where.status === "string" ? [where.status] : ["PENDING", "PROCESSING"];
      if (!row || !allowed.includes(row.status)) return [0];
      if ("attempted_at" in where && where.attempted_at !== row.attempted_at) return [0];
      Object.assign(row, values);
      return [1];
    });
    save = vi.fn(async () => this);
    toJSON() {
      const { save: _save, payment: _payment, ...rest } = this as any;
      return rest;
    }
  }
  return { Refund };
});

import { PayMongoApiError } from "../paymongo/PayMongoClient";
import { RefundService } from "./RefundService";

const LONG_AGO = new Date(Date.now() - 60 * 60 * 1000);

function addBooking(provider: "PAYMONGO" | "MANUAL", overrides: Record<string, unknown> = {}) {
  const reservation = {
    id: 55,
    user_id: 4,
    total_price: "1740.00",
    deposit_amount: "500.00",
    deposit_status: "HELD",
    save: vi.fn(async () => undefined)
  };
  store.reservations.push(reservation);
  store.payments.push({
    id: 9,
    user_id: 4,
    reservation_ids: [55],
    amount: "2240.00",
    status: "APPROVED",
    payment_purpose: "INITIAL_RESERVATION",
    provider,
    paymongo_payment_id: provider === "PAYMONGO" ? "pay_1" : null,
    save: vi.fn(async () => undefined),
    ...overrides
  });
  return reservation as any;
}

describe("RefundService", () => {
  const gateway = { createRefund: vi.fn(), retrieveRefund: vi.fn(), listPaymentRefunds: vi.fn() };
  const notifications = { create: vi.fn(async () => ({}) as never), createForAdmin: vi.fn(async () => []) };
  let service: RefundService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    store.refunds.length = store.payments.length = store.reservations.length = 0;
    service = new RefundService(gateway, notifications);
  });

  const cancel = async (reservation: any) => {
    const refunds = await service.planBookingRefunds(reservation, { reason: "RENTER_CANCELLED", actorId: 4 }, tx as never);
    await service.deliver(refunds);
    return refunds;
  };

  it("refunds the rental, courier, deposit and paid surcharge of a PayMongo booking", async () => {
    const reservation = addBooking("PAYMONGO");
    store.payments.push({
      ...store.payments[0],
      id: 10,
      amount: "250.00",
      payment_purpose: "RESERVATION_ADJUSTMENT",
      paymongo_payment_id: "pay_2"
    });
    gateway.createRefund.mockImplementation(async (input) => ({ id: `ref_${input.paymentId}`, status: "succeeded" }));

    const refunds = await cancel(reservation);

    expect(gateway.createRefund.mock.calls.map(([input]) => [input.paymentId, input.amount])).toEqual([
      ["pay_1", 224000],
      ["pay_2", 25000]
    ]);
    expect(refunds.map((refund) => refund.status)).toEqual(["SUCCEEDED", "SUCCEEDED"]);
    expect(reservation.deposit_status).toBe("RETURNED");
  });

  it("asks a receipt shop to send the money instead of calling PayMongo", async () => {
    const [refund] = await cancel(addBooking("MANUAL"));

    expect(gateway.createRefund).not.toHaveBeenCalled();
    expect(refund).toMatchObject({ method: "SHOP", status: "NEEDS_ACTION", amount: 2240 });
    expect(notifications.create).toHaveBeenCalledWith(7, "REFUND_TO_SEND", "Send ₱2,240 back", expect.any(String));

    await service.markSentByShop(7, refund.id, "/uploads/proofs/1.jpg");
    expect(refund.status).toBe("SENT");
    await expect(service.confirmArrived(99, refund.id)).rejects.toThrow("Refund not found");
    await service.confirmArrived(4, refund.id);
    expect(refund.status).toBe("SUCCEEDED");
    expect(store.reservations[0].deposit_status).toBe("RETURNED");
  });

  it("plans the same refund only once and never more than was paid", async () => {
    const reservation = addBooking("PAYMONGO");
    gateway.createRefund.mockResolvedValue({ id: "ref_1", status: "pending" });
    await cancel(reservation);
    await cancel(reservation);
    expect(store.refunds).toHaveLength(1);
    expect(gateway.createRefund).toHaveBeenCalledTimes(1);

    await expect(
      service.planRentalRefund(reservation, { reason: "DISPUTE_DECISION", actorId: 1, amount: 1 }, tx as never)
    ).rejects.toThrow("more than what was paid");
  });

  it("checks with PayMongo after a timeout instead of refunding twice", async () => {
    const reservation = addBooking("PAYMONGO");
    gateway.createRefund.mockRejectedValueOnce(new Error("timeout"));
    const [refund] = await cancel(reservation);
    expect(refund.status).toBe("PENDING");

    await service.checkOpenRefunds();
    expect(gateway.createRefund).toHaveBeenCalledTimes(1);
    expect(gateway.listPaymentRefunds).not.toHaveBeenCalled();

    refund.attempted_at = LONG_AGO;
    gateway.listPaymentRefunds.mockResolvedValue([
      { id: "ref_1", status: "succeeded", amount: 224000, reference: `snapcos-refund-${refund.id}` }
    ]);
    await service.checkOpenRefunds();
    expect(gateway.createRefund).toHaveBeenCalledTimes(1);
    expect(refund).toMatchObject({ status: "SUCCEEDED", provider_refund_id: "ref_1" });
  });

  it("sends again only when PayMongo says the first try never arrived", async () => {
    const reservation = addBooking("PAYMONGO");
    gateway.createRefund.mockRejectedValueOnce(new Error("timeout")).mockResolvedValue({ id: "ref_2", status: "pending" });
    const [refund] = await cancel(reservation);
    refund.attempted_at = LONG_AGO;
    gateway.listPaymentRefunds.mockResolvedValue([]);
    await service.checkOpenRefunds();
    expect(gateway.createRefund).toHaveBeenCalledTimes(2);
    expect(refund).toMatchObject({ status: "PROCESSING", provider_refund_id: "ref_2" });
  });

  it("hands over to the team when PayMongo can't say what happened", async () => {
    const reservation = addBooking("PAYMONGO");
    gateway.createRefund.mockRejectedValueOnce(new Error("timeout"));
    const [refund] = await cancel(reservation);
    refund.attempted_at = LONG_AGO;
    gateway.listPaymentRefunds.mockResolvedValue(null);
    await service.checkOpenRefunds();
    expect(refund.status).toBe("NEEDS_ACTION");
    expect(notifications.createForAdmin).toHaveBeenCalledTimes(1);
  });

  it("keeps a retry in the team's queue when PayMongo rejects even the check", async () => {
    gateway.createRefund.mockRejectedValueOnce(new PayMongoApiError("No such payment", 404));
    const [refund] = await cancel(addBooking("PAYMONGO"));
    gateway.listPaymentRefunds.mockRejectedValueOnce(new PayMongoApiError("No such payment", 404));
    await service.retryByTeam(refund.id);
    expect(refund).toMatchObject({ status: "NEEDS_ACTION", failure_reason: "No such payment" });
    expect(gateway.createRefund).toHaveBeenCalledTimes(1);
  });

  it("leaves a retry open when PayMongo is down, and checks again later", async () => {
    gateway.createRefund.mockRejectedValueOnce(new PayMongoApiError("Not allowed", 400));
    const [refund] = await cancel(addBooking("PAYMONGO"));
    gateway.listPaymentRefunds.mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce([]);
    await service.retryByTeam(refund.id);
    expect(refund.status).toBe("PENDING");

    gateway.createRefund.mockResolvedValueOnce({ id: "ref_9", status: "pending" });
    await service.checkOpenRefunds();
    expect(refund).toMatchObject({ status: "PROCESSING", provider_refund_id: "ref_9" });
  });

  it("queues a refund PayMongo refuses, and lets the team finish it", async () => {
    gateway.createRefund.mockRejectedValue(new PayMongoApiError("QR Ph payments cannot be refunded", 400));
    const [refund] = await cancel(addBooking("PAYMONGO"));
    expect(refund).toMatchObject({ status: "NEEDS_ACTION", failure_reason: "QR Ph payments cannot be refunded" });

    await expect(service.settleByTeam(1, refund.id, " ")).rejects.toThrow("Say how");
    await service.settleByTeam(1, refund.id, "Sent through GCash");
    expect(refund).toMatchObject({ status: "SUCCEEDED", settled_by: 1, note: "Sent through GCash" });
  });

  it("returns the deposit, part of it, or none of it", async () => {
    gateway.createRefund.mockResolvedValue({ id: "ref_1", status: "succeeded" });
    const plan = async (amount?: number) => {
      const refunds = await service.planDepositRefund(
        store.reservations[0],
        { reason: "RETURNED_OK", actorId: 7, amount },
        tx as never
      );
      await service.deliver(refunds);
      return store.reservations[0].deposit_status;
    };
    addBooking("PAYMONGO");
    await expect(plan(501)).rejects.toThrow("more than the deposit");
    expect(await plan(200)).toBe("PARTLY_KEPT");
    expect(gateway.createRefund).toHaveBeenCalledWith(expect.objectContaining({ amount: 20000 }));
    expect(await plan()).toBe("PARTLY_KEPT");

    store.refunds.length = store.payments.length = store.reservations.length = 0;
    addBooking("PAYMONGO");
    expect(await plan(0)).toBe("KEPT");
    expect(store.refunds).toHaveLength(0);
  });

  it("rereads the refund from PayMongo when an event arrives, and trusts nothing in the event", async () => {
    gateway.createRefund.mockResolvedValue({ id: "ref_1", status: "pending" });
    const [refund] = await cancel(addBooking("PAYMONGO"));
    gateway.retrieveRefund.mockResolvedValue({ id: "ref_1", status: "succeeded" });
    const event = { data: { attributes: { type: "payment.refund.updated", data: { id: "ref_1", attributes: {} } } } };
    expect(await service.handleWebhook(event)).toBe(true);
    expect(refund.status).toBe("SUCCEEDED");
    expect(await service.handleWebhook({ data: { attributes: { type: "checkout_session.payment.paid" } } })).toBe(false);
  });
});
