import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../models/Subscription", () => ({
  Subscription: { findOne: vi.fn(), create: vi.fn() }
}));
vi.mock("../../models/SubscriptionCheckout", () => ({
  SubscriptionCheckout: { findAll: vi.fn(), findOne: vi.fn(), create: vi.fn() }
}));
vi.mock("../../models/User", () => ({
  User: { findByPk: vi.fn() }
}));

import { Subscription } from "../../models/Subscription";
import { SubscriptionCheckout } from "../../models/SubscriptionCheckout";
import { User } from "../../models/User";
import { PayMongoSubscriptionService } from "./PayMongoSubscriptionService";
import type { PayMongoEnvironmentConfig } from "./payMongoConfig";
import { MEMBERSHIP_PERIOD_MS } from "./payMongoStatus";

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

function checkoutRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 3,
    user_id: 4,
    plan_code: "PRO",
    amount: 29,
    request_reference: "subabc",
    paymongo_checkout_session_id: "cs_sub",
    paymongo_payment_id: null,
    checkout_url: "https://checkout.paymongo.com/cs_sub",
    status: "PENDING",
    provider_status: "AWAITING_PAYMENT",
    created_at: new Date(),
    save: vi.fn(async () => undefined),
    ...overrides
  };
}

function paidSession(amount = 2900, paymentId = "pay_sub") {
  return {
    id: "cs_sub",
    status: "active",
    referenceNumber: "subabc",
    checkoutUrl: "https://checkout.paymongo.com/cs_sub",
    payments: [{ id: paymentId, amount, currency: "PHP", status: "paid" }]
  };
}

describe("PayMongoSubscriptionService", () => {
  const gateway = {
    createCheckout: vi.fn(),
    retrieveCheckout: vi.fn()
  };
  let service: PayMongoSubscriptionService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PayMongoSubscriptionService(gateway, config);
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4, name: "House Owner", email: "vendor@example.com" } as never);
    vi.mocked(Subscription.findOne).mockResolvedValue(null as never);
  });

  it("opens a ₱29 checkout for PRO", async () => {
    vi.mocked(SubscriptionCheckout.findAll).mockResolvedValue([] as never);
    const created = checkoutRow({ paymongo_checkout_session_id: null, checkout_url: null });
    vi.mocked(SubscriptionCheckout.create).mockResolvedValue(created as never);
    gateway.createCheckout.mockResolvedValue({
      checkoutId: "cs_sub",
      checkoutUrl: "https://checkout.paymongo.com/cs_sub"
    });

    const result = await service.createCheckout(4, "PRO");

    expect(result.checkoutUrl).toBe("https://checkout.paymongo.com/cs_sub");
    expect(result.resumed).toBe(false);
    expect(SubscriptionCheckout.create).toHaveBeenCalledWith(
      expect.objectContaining({ plan_code: "PRO", amount: 29, status: "PENDING" })
    );
    expect(gateway.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        lineItems: [expect.objectContaining({ name: "Pro Vendor", amount: 2900 })],
        successUrl: expect.stringContaining("/vendor/subscription/return"),
        metadata: expect.objectContaining({ purpose: "vendor_subscription", planCode: "PRO" })
      })
    );
  });

  it("reuses a fresh checkout", async () => {
    vi.mocked(SubscriptionCheckout.findAll).mockResolvedValue([checkoutRow()] as never);

    const result = await service.createCheckout(4, "pro");

    expect(result.resumed).toBe(true);
    expect(gateway.createCheckout).not.toHaveBeenCalled();
  });

  it("activates Pro Vendor for 30 days when the paid amount matches", async () => {
    const checkout = checkoutRow();
    vi.mocked(SubscriptionCheckout.findOne).mockResolvedValue(checkout as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession());
    const created = { plan_name: "Pro Vendor", status: "ACTIVE", toJSON: () => ({ plan_name: "Pro Vendor", status: "ACTIVE" }) };
    vi.mocked(Subscription.create).mockResolvedValue(created as never);
    vi.mocked(Subscription.findOne)
      .mockResolvedValueOnce(null as never)
      .mockResolvedValueOnce(created as never);

    const before = Date.now();
    const result = await service.syncByReference(4, "subabc");

    expect(result.status).toBe("PAID");
    expect(Subscription.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 4,
        plan_name: "Pro Vendor",
        status: "ACTIVE"
      })
    );
    const args = vi.mocked(Subscription.create).mock.calls[0][0];
    expect(new Date(args.end_date).getTime() - new Date(args.start_date).getTime()).toBe(MEMBERSHIP_PERIOD_MS);
    expect(new Date(args.start_date).getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(checkout.status).toBe("PAID");
    expect(checkout.paymongo_payment_id).toBe("pay_sub");
  });

  it("extends an active membership by 30 days from the current end", async () => {
    const checkout = checkoutRow();
    vi.mocked(SubscriptionCheckout.findOne).mockResolvedValue(checkout as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession());
    const end = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const existing = {
      status: "ACTIVE",
      plan_name: "Pro Vendor",
      start_date: new Date("2026-01-01T00:00:00.000Z"),
      end_date: end,
      save: vi.fn(async () => undefined),
      toJSON() {
        return { status: this.status, end_date: this.end_date, plan_name: this.plan_name };
      }
    };
    vi.mocked(Subscription.findOne).mockResolvedValue(existing as never);

    const result = await service.syncByReference(4, "subabc");

    expect(result.status).toBe("PAID");
    expect(Subscription.create).not.toHaveBeenCalled();
    expect(new Date(existing.end_date).getTime()).toBe(end.getTime() + MEMBERSHIP_PERIOD_MS);
    expect(existing.start_date).toEqual(new Date("2026-01-01T00:00:00.000Z"));
  });

  it("does not extend twice for the same PayMongo payment id", async () => {
    const checkout = checkoutRow();
    vi.mocked(SubscriptionCheckout.findOne).mockResolvedValue(checkout as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession());
    vi.mocked(Subscription.create).mockResolvedValue({ toJSON: () => ({ status: "ACTIVE" }) } as never);
    vi.mocked(Subscription.findOne).mockResolvedValue(null as never);

    await service.syncByReference(4, "subabc");
    await service.syncByReference(4, "subabc");

    expect(Subscription.create).toHaveBeenCalledTimes(1);
  });

  it("does not activate when the amount does not match", async () => {
    const checkout = checkoutRow();
    vi.mocked(SubscriptionCheckout.findOne).mockResolvedValue(checkout as never);
    gateway.retrieveCheckout.mockResolvedValue(paidSession(100));

    const result = await service.syncByReference(4, "subabc");

    expect(result.status).toBe("PENDING");
    expect(checkout.provider_status).toBe("AMOUNT_MISMATCH");
    expect(Subscription.create).not.toHaveBeenCalled();
  });

  it("refuses an unknown plan", async () => {
    await expect(service.createCheckout(4, "Pro Vendor")).rejects.toThrow("Invalid subscription plan");
  });

  it("refuses when PayMongo is not configured", async () => {
    const disabled = new PayMongoSubscriptionService(gateway, { ...config, enabled: false });
    await expect(disabled.createCheckout(4, "PRO")).rejects.toThrow("PayMongo checkout is not configured");
  });
});