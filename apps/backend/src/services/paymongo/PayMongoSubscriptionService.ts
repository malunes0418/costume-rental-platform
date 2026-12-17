import crypto from "crypto";
import { Op } from "sequelize";
import { Subscription } from "../../models/Subscription";
import { SubscriptionCheckout } from "../../models/SubscriptionCheckout";
import type { SubscriptionAttributes } from "../../models/Subscription";
import { User } from "../../models/User";
import { HttpError } from "./httpError";
import type { PayMongoClient } from "./PayMongoClient";
import type { PayMongoEnvironmentConfig } from "./payMongoConfig";
import {
  MEMBERSHIP_PERIOD_MS,
  paidPayment,
  pesosToCentavos,
  PRO_VENDOR_PLAN,
  readWebhookCheckout,
  settlementFromRecord
} from "./payMongoStatus";

const CHECKOUT_TTL_MS = 50 * 60 * 1000;

export interface PayMongoSubscriptionCheckoutResult {
  checkoutUrl: string;
  reference: string;
  checkoutId: number;
  resumed: boolean;
}

export interface PayMongoSubscriptionSyncResult {
  status: "PAID" | "FAILED" | "PENDING";
  subscription: SubscriptionAttributes | null;
}

export class PayMongoSubscriptionService {
  constructor(
    private gateway: Pick<PayMongoClient, "createCheckout" | "retrieveCheckout">,
    private config: PayMongoEnvironmentConfig
  ) {}

  async createCheckout(userId: number, planName: string): Promise<PayMongoSubscriptionCheckoutResult> {
    this.assertConfigured();
    const planCode = String(planName || "").trim().toUpperCase();
    if (planCode !== PRO_VENDOR_PLAN.code) {
      throw new HttpError("Invalid subscription plan", 400);
    }

    const existing = await SubscriptionCheckout.findAll({
      where: { user_id: userId, plan_code: PRO_VENDOR_PLAN.code, status: "PENDING" }
    });
    const reusable = existing.find((checkout) => this.isFresh(checkout));
    if (reusable?.checkout_url && reusable.request_reference) {
      return {
        checkoutUrl: reusable.checkout_url,
        reference: reusable.request_reference,
        checkoutId: reusable.id,
        resumed: true
      };
    }
    for (const checkout of existing) {
      checkout.status = "FAILED";
      checkout.provider_status = "REPLACED";
      await checkout.save();
    }

    const reference = newReference();
    const checkout = await SubscriptionCheckout.create({
      user_id: userId,
      plan_code: PRO_VENDOR_PLAN.code,
      amount: PRO_VENDOR_PLAN.amountPesos,
      request_reference: reference,
      status: "PENDING",
      provider_status: "CHECKOUT_PENDING"
    });

    const buyer = await User.findByPk(userId);
    const name = (buyer?.name || "").trim();
    try {
      const session = await this.gateway.createCheckout({
        lineItems: [
          {
            name: PRO_VENDOR_PLAN.label,
            amount: pesosToCentavos(PRO_VENDOR_PLAN.amountPesos),
            currency: "PHP",
            quantity: 1,
            description: "30 days of Pro Vendor membership"
          }
        ],
        successUrl: this.returnUrl("success", reference),
        cancelUrl: this.returnUrl("cancel", reference),
        referenceNumber: reference,
        description: `${PRO_VENDOR_PLAN.label} membership`,
        metadata: { purpose: "vendor_subscription", planCode: PRO_VENDOR_PLAN.code, checkoutId: String(checkout.id) },
        billing: name || buyer?.email ? { name: name || undefined, email: buyer?.email || undefined } : undefined
      });
      checkout.paymongo_checkout_session_id = session.checkoutId;
      checkout.checkout_url = session.checkoutUrl;
      checkout.provider_status = "AWAITING_PAYMENT";
      await checkout.save();
      return {
        checkoutUrl: session.checkoutUrl,
        reference,
        checkoutId: checkout.id,
        resumed: false
      };
    } catch (error) {
      checkout.status = "FAILED";
      checkout.provider_status = "CHECKOUT_FAILED";
      await checkout.save();
      if (error instanceof HttpError) throw error;
      console.error("[PayMongo] Subscription checkout failed:", error instanceof Error ? error.message : error);
      throw new HttpError("PayMongo checkout could not be started. Try again in a moment.", 502);
    }
  }

  async syncByReference(userId: number, reference: string): Promise<PayMongoSubscriptionSyncResult> {
    this.assertConfigured();
    const checkout = await SubscriptionCheckout.findOne({
      where: { request_reference: reference, user_id: userId }
    });
    if (!checkout) throw new HttpError("PayMongo subscription checkout not found", 404);
    const status = await this.syncCheckout(checkout);
    const subscription = await this.currentSubscription(userId);
    return { status, subscription: subscription ? subscription.toJSON() : null };
  }

  async handleWebhook(payload: unknown): Promise<boolean> {
    this.assertConfigured();
    const located = readWebhookCheckout(payload);
    const checkout = located.referenceNumber
      ? await SubscriptionCheckout.findOne({ where: { request_reference: located.referenceNumber } })
      : located.sessionId
        ? await SubscriptionCheckout.findOne({ where: { paymongo_checkout_session_id: located.sessionId } })
        : null;
    if (!checkout) return false;
    await this.syncCheckout(checkout);
    return true;
  }

  private assertConfigured() {
    if (!this.config.enabled) {
      throw new HttpError("PayMongo checkout is not configured", 503);
    }
  }

  private async syncCheckout(checkout: SubscriptionCheckout): Promise<"PAID" | "FAILED" | "PENDING"> {
    if (checkout.status === "PAID") return "PAID";
    if (checkout.status === "FAILED") return "FAILED";
    if (!checkout.paymongo_checkout_session_id) return "PENDING";

    const retrieved = await this.gateway.retrieveCheckout(checkout.paymongo_checkout_session_id);
    const referenceMatches = retrieved.referenceNumber
      ? retrieved.referenceNumber === checkout.request_reference
      : retrieved.id === checkout.paymongo_checkout_session_id;
    if (!referenceMatches) {
      checkout.provider_status = "REFERENCE_MISMATCH";
      await checkout.save();
      return "PENDING";
    }

    const settlement = settlementFromRecord(retrieved);
    if (settlement === "PAID") {
      const paid = paidPayment(retrieved);
      const expected = pesosToCentavos(Number(checkout.amount));
      if (!paid || paid.amount !== expected) {
        checkout.provider_status = "AMOUNT_MISMATCH";
        await checkout.save();
        console.error(
          `[PayMongo] Subscription amount mismatch for checkout ${checkout.id}: expected ${expected} centavos, PayMongo reported ${paid?.amount ?? "none"}`
        );
        return "PENDING";
      }
      if (checkout.paymongo_payment_id === paid.id) {
        checkout.status = "PAID";
        checkout.provider_status = "PAYMENT_SUCCESS";
        await checkout.save();
        return "PAID";
      }
      await this.extendMembership(checkout.user_id);
      checkout.paymongo_payment_id = paid.id;
      checkout.status = "PAID";
      checkout.provider_status = "PAYMENT_SUCCESS";
      await checkout.save();
      return "PAID";
    }

    if (settlement === "EXPIRED") {
      checkout.status = "FAILED";
      checkout.provider_status = "EXPIRED";
      await checkout.save();
      return "FAILED";
    }

    checkout.provider_status = "PENDING";
    await checkout.save();
    return "PENDING";
  }

  private async extendMembership(userId: number) {
    const now = new Date();
    const existing = await Subscription.findOne({ where: { user_id: userId } });
    if (!existing) {
      await Subscription.create({
        user_id: userId,
        plan_name: PRO_VENDOR_PLAN.label,
        status: "ACTIVE",
        start_date: now,
        end_date: new Date(now.getTime() + MEMBERSHIP_PERIOD_MS)
      });
      return;
    }

    const end = new Date(existing.end_date);
    const stillActive = existing.status === "ACTIVE" && end.getTime() > now.getTime();
    const base = stillActive ? end : now;
    if (!stillActive) existing.start_date = now;
    existing.end_date = new Date(base.getTime() + MEMBERSHIP_PERIOD_MS);
    existing.status = "ACTIVE";
    existing.plan_name = PRO_VENDOR_PLAN.label;
    await existing.save();
  }

  private async currentSubscription(userId: number) {
    return Subscription.findOne({
      where: {
        user_id: userId,
        status: { [Op.in]: ["ACTIVE", "TRIALING"] },
        end_date: { [Op.gt]: new Date() }
      }
    });
  }

  private isFresh(checkout: SubscriptionCheckout) {
    const created = new Date(checkout.created_at).getTime();
    return Boolean(checkout.checkout_url) && Number.isFinite(created) && Date.now() - created < CHECKOUT_TTL_MS;
  }

  private returnUrl(result: "success" | "cancel", reference: string) {
    const url = new URL("/vendor/subscription/return", this.config.frontendBaseUrl);
    url.searchParams.set("result", result);
    url.searchParams.set("ref", reference);
    return url.toString();
  }
}

function newReference() {
  return `sub${crypto.randomBytes(16).toString("hex")}`;
}
