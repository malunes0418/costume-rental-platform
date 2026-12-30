import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../config/db", () => ({
  sequelize: { transaction: vi.fn() }
}));
vi.mock("../NotificationService", () => ({
  NotificationService: class {
    create = vi.fn(async () => ({}));
  }
}));
vi.mock("../PaymentService", () => ({
  PaymentService: class {},
  PaymentNoLongerNeededError: class extends Error {}
}));
vi.mock("../../models/Payment", () => ({
  Payment: { create: vi.fn(), findByPk: vi.fn(), findAll: vi.fn(), findOne: vi.fn() }
}));
vi.mock("../../models/Reservation", () => ({
  Reservation: { findOne: vi.fn(), findAll: vi.fn() }
}));
vi.mock("../../models/ReservationItem", () => ({ ReservationItem: {} }));
vi.mock("../../models/Costume", () => ({ Costume: {} }));
vi.mock("../../models/ReservationAdjustment", () => ({
  ReservationAdjustment: { findByPk: vi.fn() }
}));
vi.mock("../../models/User", () => ({
  User: { findByPk: vi.fn() }
}));

import { Payment } from "../../models/Payment";
import { Reservation } from "../../models/Reservation";
import { User } from "../../models/User";
import { PayMongoCheckoutService } from "./PayMongoCheckoutService";
import type { PayMongoEnvironmentConfig } from "./payMongoConfig";

const config = {
  enabled: true,
  frontendBaseUrl: "http://localhost:3000",
  publicKey: "pk_test",
  secretKey: "sk_test",
  baseUrl: "https://api.paymongo.com",
  mode: "test",
  webhookSecret: "whsk",
  publicApiBaseUrl: "",
  webhookUrl: ""
} as PayMongoEnvironmentConfig;

function reservation() {
  return {
    id: 55,
    user_id: 4,
    status: "PENDING_PAYMENT",
    total_price: 1500,
    items: [{ Costume: { id: 10, name: "Elsa Gown", owner_id: 7 } }]
  };
}

function paidSession(amount = 150000, paymentId = "pay_1") {
  return {
    id: "cs_1",
    status: "active",
    referenceNumber: "crabc",
    checkoutUrl: "https://checkout.paymongo.com/cs_1",
    payments: [{ id: paymentId, amount, currency: "PHP", status: "paid" }]
  };
}

function paymentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 9,
    user_id: 4,
    reservation_ids: [55],
    amount: 1500,
    status: "PENDING",
    provider: "PAYMONGO",
    payment_purpose: "INITIAL_RESERVATION",
    request_reference: "crabc",
    paymongo_checkout_session_id: "cs_1",
    checkout_url: "https://checkout.paymongo.com/cs_1",
    created_at: new Date(),
    proof_url: null,
    notes: "",
    provider_status: "AWAITING_PAYMENT",
    paymongo_payment_id: null,
    save: vi.fn(async () => undefined),
    toJSON() {
      return { ...this, save: undefined };
    },
    ...overrides
  };
}

describe("PayMongoCheckoutService", () => {
  const gateway = {
    createCheckout: vi.fn(),
    retrieveCheckout: vi.fn(),
    expireCheckout: vi.fn()
  };
  const refunds = { refundUnusedPayment: vi.fn(async () => undefined) };
  const paymentService = {
    approveCapturedPayment: vi.fn(),
    rejectOpenPayment: vi.fn()
  };
  const notifications = { create: vi.fn(async () => ({})) };
  let service: PayMongoCheckoutService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PayMongoCheckoutService(gateway, paymentService, notifications as never, config, refunds);
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4, name: "Juan Dela Cruz", email: "juan@example.com" } as never);
  });

  it("opens a PayMongo checkout for a pending reservation and stores the redirect", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);
    vi.mocked(Payment.findAll).mockResolvedValue([] as never);
    const created = paymentRow({ paymongo_checkout_session_id: null, checkout_url: null, request_reference: "cr-new" });
    vi.mocked(Payment.create).mockResolvedValue(created as never);
    gateway.createCheckout.mockResolvedValue({
      checkoutId: "cs_1",
      checkoutUrl: "https://checkout.paymongo.com/cs_1"
    });

    const result = await service.createCheckout(4, { reservationIds: [55] });

    expect(result.checkoutUrl).toBe("https://checkout.paymongo.com/cs_1");
    expect(result.resumed).toBe(false);
    expect(gateway.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceNumber: expect.stringMatching(/^cr[0-9a-f]{32}$/),
        lineItems: [expect.objectContaining({ name: "Elsa Gown", amount: 150000, currency: "PHP" })],
        successUrl: expect.stringContaining("/payments/paymongo/return"),
        metadata: expect.objectContaining({ purpose: "rental" })
      })
    );
    expect(Payment.create).toHaveBeenCalledWith(expect.objectContaining({ provider: "PAYMONGO", amount: 1500 }));
    expect(created.paymongo_checkout_session_id).toBe("cs_1");
    expect(created.save).toHaveBeenCalled();
  });

  it("shows the deposit as its own line and charges it with the rental", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([{ ...reservation(), deposit_amount: "500.00" }] as never);
    vi.mocked(Payment.findAll).mockResolvedValue([] as never);
    vi.mocked(Payment.create).mockResolvedValue(paymentRow() as never);
    gateway.createCheckout.mockResolvedValue({ checkoutId: "cs_1", checkoutUrl: "https://checkout.paymongo.com/cs_1" });

    await service.createCheckout(4, { reservationIds: [55] });

    expect(Payment.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 2000 }));
    expect(gateway.createCheckout.mock.calls[0][0].lineItems.map((line: any) => [line.name, line.amount])).toEqual([
      ["Elsa Gown", 150000],
      ["Deposit for Elsa Gown", 50000]
    ]);
  });

  it("refuses PayMongo for a shop that takes receipts", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([{ ...reservation(), checkout_method: "RECEIPT" }] as never);
    await expect(service.createCheckout(4, { reservationIds: [55] })).rejects.toThrow("takes payments directly");
  });

  it("sends money back when it arrives after the booking ended", async () => {
    const payment = paymentRow({ status: "REJECTED" });
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession());

    expect((await service.syncByReference(4, "crabc")).status).toBe("FAILED");
    await service.syncByReference(4, "crabc");

    expect(refunds.refundUnusedPayment).toHaveBeenCalledTimes(1);
    expect(payment).toMatchObject({ provider_status: "PAID_UNUSED", paymongo_payment_id: "pay_1" });
  });

  it("closes an open checkout so it can't take money any more", async () => {
    const payment = paymentRow();
    gateway.retrieveCheckout.mockResolvedValue({ ...paidSession(), payments: [] });
    await service.closeCheckout(payment as never);
    expect(gateway.expireCheckout).toHaveBeenCalledWith("cs_1");
    expect(paymentService.rejectOpenPayment).toHaveBeenCalled();
  });

  it("reuses a fresh PayMongo checkout instead of charging twice", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);
    vi.mocked(Payment.findAll).mockResolvedValue([paymentRow()] as never);

    const result = await service.createCheckout(4, { reservationIds: [55] });

    expect(result.resumed).toBe(true);
    expect(result.checkoutUrl).toContain("cs_1");
    expect(gateway.createCheckout).not.toHaveBeenCalled();
  });

  it("approves the booking only after PayMongo reports the same centavo amount as paid", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession());
    paymentService.approveCapturedPayment.mockResolvedValue({ alreadySettled: false, payment });
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);

    const result = await service.syncByReference(4, "crabc");

    expect(result.status).toBe("PAID");
    expect(payment.provider_status).not.toBe("AMOUNT_MISMATCH");
    expect(payment.paymongo_payment_id).toBe("pay_1");
    expect(paymentService.approveCapturedPayment).toHaveBeenCalledWith(9, "PayMongo payment pay_1");
    expect(notifications.create).toHaveBeenCalledWith(
      7,
      "PAYMENT_APPROVED",
      "PayMongo payment received",
      expect.stringContaining("#55")
    );
  });

  it("does not approve a payment when PayMongo's amount does not match", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession(100));

    await service.handleWebhook({
      data: { attributes: { data: { id: "cs_1", attributes: { reference_number: "crabc" } } } }
    });

    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
    expect(payment.provider_status).toBe("AMOUNT_MISMATCH");
  });

  it("does not treat a webhook as paid while PayMongo still shows an unpaid checkout", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "cs_1",
      status: "active",
      referenceNumber: "crabc",
      checkoutUrl: "https://checkout.paymongo.com/cs_1",
      payments: []
    });

    await service.handleWebhook({
      data: {
        attributes: {
          type: "checkout_session.payment.paid",
          data: { id: "cs_1", attributes: { reference_number: "crabc" } }
        }
      }
    });

    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
    expect(payment.provider_status).not.toBe("PAYMENT_SUCCESS");
  });

  it("rejects an expired checkout without approving it", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "cs_1",
      status: "expired",
      referenceNumber: "crabc",
      checkoutUrl: "",
      payments: []
    });

    await service.handleWebhook({
      data: { attributes: { data: { id: "cs_1", attributes: { reference_number: "crabc" } } } }
    });

    expect(paymentService.rejectOpenPayment).toHaveBeenCalledWith(9, "PayMongo checkout expired");
    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
  });

  it("refuses to start checkout when PayMongo keys are missing", async () => {
    const disabled = new PayMongoCheckoutService(gateway, paymentService, notifications as never, {
      ...config,
      enabled: false
    });
    await expect(disabled.createCheckout(4, { reservationIds: [55] })).rejects.toThrow(
      "PayMongo checkout is not configured"
    );
  });
});
