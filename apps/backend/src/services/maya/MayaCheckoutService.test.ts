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
  PaymentService: class {}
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
import { MayaCheckoutService } from "./MayaCheckoutService";
import type { MayaEnvironmentConfig } from "./mayaConfig";

const config = {
  enabled: true,
  frontendBaseUrl: "http://localhost:3000",
  publicKey: "pk",
  secretKey: "sk",
  baseUrl: "https://pg-sandbox.paymaya.com",
  environment: "sandbox",
  webhookToken: "token",
  enforceIp: false,
  publicApiBaseUrl: "",
  webhookUrl: ""
} as MayaEnvironmentConfig;

function reservation() {
  return {
    id: 55,
    user_id: 4,
    status: "PENDING_PAYMENT",
    total_price: 1500,
    items: [{ Costume: { id: 10, name: "Elsa Gown", owner_id: 7 } }]
  };
}

function paymentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 9,
    user_id: 4,
    reservation_ids: [55],
    amount: 1500,
    status: "PENDING",
    provider: "MAYA",
    payment_purpose: "INITIAL_RESERVATION",
    request_reference: "crabc",
    maya_checkout_id: "chk_1",
    checkout_url: "https://payments.maya.ph/checkout?id=chk_1",
    created_at: new Date(),
    proof_url: null,
    notes: "",
    provider_status: "AWAITING_PAYMENT",
    maya_receipt_number: null,
    save: vi.fn(async () => undefined),
    toJSON() {
      return { ...this, save: undefined };
    },
    ...overrides
  };
}

describe("MayaCheckoutService", () => {
  const gateway = {
    createCheckout: vi.fn(),
    retrieveCheckout: vi.fn()
  };
  const paymentService = {
    approveCapturedPayment: vi.fn(),
    rejectOpenPayment: vi.fn()
  };
  const notifications = { create: vi.fn(async () => ({})) };
  let service: MayaCheckoutService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new MayaCheckoutService(gateway, paymentService, notifications as never, config);
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4, name: "Juan Dela Cruz", email: "juan@example.com" } as never);
  });

  it("opens a Maya checkout for a pending reservation and stores the redirect", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);
    vi.mocked(Payment.findAll).mockResolvedValue([] as never);
    const created = paymentRow({ maya_checkout_id: null, checkout_url: null, request_reference: "cr-new" });
    vi.mocked(Payment.create).mockResolvedValue(created as never);
    gateway.createCheckout.mockResolvedValue({
      checkoutId: "chk_1",
      redirectUrl: "https://payments.maya.ph/checkout?id=chk_1"
    });

    const result = await service.createCheckout(4, { reservationIds: [55] });

    expect(result.checkoutUrl).toBe("https://payments.maya.ph/checkout?id=chk_1");
    expect(result.resumed).toBe(false);
    expect(gateway.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        totalAmount: expect.objectContaining({ value: 1500, currency: "PHP" }),
        requestReferenceNumber: expect.stringMatching(/^cr[0-9a-f]{32}$/),
        items: [expect.objectContaining({ name: "Elsa Gown", totalAmount: { value: 1500 } })]
      })
    );
    expect(Payment.create).toHaveBeenCalledWith(expect.objectContaining({ provider: "MAYA", amount: 1500 }));
    expect(created.maya_checkout_id).toBe("chk_1");
    expect(created.save).toHaveBeenCalled();
  });

  it("reuses a fresh Maya checkout instead of charging twice", async () => {
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);
    vi.mocked(Payment.findAll).mockResolvedValue([paymentRow()] as never);

    const result = await service.createCheckout(4, { reservationIds: [55] });

    expect(result.resumed).toBe(true);
    expect(result.checkoutUrl).toContain("chk_1");
    expect(gateway.createCheckout).not.toHaveBeenCalled();
  });

  it("approves when Maya reports the paid total on totalAmount.amount", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      status: "COMPLETED",
      paymentStatus: "PAYMENT_SUCCESS",
      requestReferenceNumber: "crabc",
      receiptNumber: "rcpt_amount",
      totalAmount: { amount: "1500", currency: "PHP", details: { subtotal: "1500" } }
    });
    paymentService.approveCapturedPayment.mockResolvedValue({ alreadySettled: false, payment });
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);

    const result = await service.syncByReference(4, "crabc");

    expect(result.status).toBe("PAID");
    expect(payment.provider_status).not.toBe("AMOUNT_MISMATCH");
    expect(paymentService.approveCapturedPayment).toHaveBeenCalledWith(9, "Maya receipt rcpt_amount");
  });

  it("approves the booking only after Maya reports the same amount as paid", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      paymentStatus: "PAYMENT_SUCCESS",
      requestReferenceNumber: "crabc",
      receiptNumber: "rcpt_1",
      totalAmount: { value: "1500.00", currency: "PHP" }
    });
    paymentService.approveCapturedPayment.mockResolvedValue({ alreadySettled: false, payment });
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);

    const result = await service.syncByReference(4, "crabc");

    expect(result.status).toBe("PAID");
    expect(paymentService.approveCapturedPayment).toHaveBeenCalledWith(9, "Maya receipt rcpt_1");
    expect(notifications.create).toHaveBeenCalledWith(
      7,
      "PAYMENT_APPROVED",
      "Maya payment received",
      expect.stringContaining("#55")
    );
  });

  it("does not approve a payment when Maya's amount does not match", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      paymentStatus: "PAYMENT_SUCCESS",
      requestReferenceNumber: "crabc",
      totalAmount: { value: "1.00", currency: "PHP" }
    });

    await service.handleWebhook({ requestReferenceNumber: "crabc", id: "chk_1", paymentStatus: "PAYMENT_SUCCESS" });

    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
    expect(payment.provider_status).toBe("AMOUNT_MISMATCH");
  });

  it("approves when the webhook says paid and checkout retrieve is only COMPLETED", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      status: "COMPLETED",
      requestReferenceNumber: "crabc",
      totalAmount: { value: "1500.00", currency: "PHP" }
    });
    paymentService.approveCapturedPayment.mockResolvedValue({ alreadySettled: false, payment });
    vi.mocked(Reservation.findAll).mockResolvedValue([reservation()] as never);

    await service.handleWebhook({
      id: "chk_1",
      status: "COMPLETED",
      paymentStatus: "PAYMENT_SUCCESS",
      requestReferenceNumber: "crabc",
      receiptNumber: "rcpt_maya",
      totalAmount: { value: "1500.00", currency: "PHP" }
    });

    expect(paymentService.approveCapturedPayment).toHaveBeenCalledWith(9, "Maya receipt rcpt_maya");
  });

  it("does not treat a webhook as paid while Maya still shows an unpaid checkout", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      status: "PENDING_PAYMENT",
      paymentStatus: "PENDING_TOKEN",
      requestReferenceNumber: "crabc",
      totalAmount: { value: "1500.00", currency: "PHP" }
    });

    await service.handleWebhook({
      id: "chk_1",
      paymentStatus: "PAYMENT_SUCCESS",
      requestReferenceNumber: "crabc",
      totalAmount: { value: "1500.00", currency: "PHP" }
    });

    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
    expect(payment.provider_status).not.toBe("PAYMENT_SUCCESS");
  });

  it("rejects an expired checkout without approving it", async () => {
    const payment = paymentRow();
    vi.mocked(Payment.findOne).mockResolvedValue(payment as never);
    gateway.retrieveCheckout.mockResolvedValue({
      id: "chk_1",
      paymentStatus: "PAYMENT_EXPIRED",
      requestReferenceNumber: "crabc"
    });

    await service.handleWebhook({ requestReferenceNumber: "crabc" });

    expect(paymentService.rejectOpenPayment).toHaveBeenCalledWith(9, "Maya checkout expired");
    expect(paymentService.approveCapturedPayment).not.toHaveBeenCalled();
  });

  it("refuses to start checkout when Maya keys are missing", async () => {
    const disabled = new MayaCheckoutService(gateway, paymentService, notifications as never, {
      ...config,
      enabled: false
    });
    await expect(disabled.createCheckout(4, { reservationIds: [55] })).rejects.toThrow(
      "Maya checkout is not configured"
    );
  });
});
