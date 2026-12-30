import type { PayMongoEnvironmentConfig } from "./payMongoConfig";
import { asRecord, PAYMONGO_PAYMENT_METHOD_TYPES, type PayMongoCheckoutRecord, type PayMongoPaymentRecord, type PayMongoRefundRecord } from "./payMongoStatus";

export interface PayMongoCheckoutSession {
  checkoutId: string;
  checkoutUrl: string;
}

export interface PayMongoLineItem {
  name: string;
  amount: number;
  currency: "PHP";
  quantity: number;
  description?: string;
}

export interface PayMongoCheckoutCreateInput {
  lineItems: PayMongoLineItem[];
  successUrl: string;
  cancelUrl: string;
  referenceNumber: string;
  description: string;
  metadata: Record<string, string>;
  billing?: { name?: string; email?: string };
}

export interface PayMongoWebhookRegistration {
  url: string;
  events: string[];
  secretKey?: string;
}

export const PAYMONGO_CHECKOUT_PAID_EVENT = "checkout_session.payment.paid";
export const PAYMONGO_REFUND_EVENTS = ["payment.refunded", "payment.refund.updated"] as const;
const REQUEST_TIMEOUT_MS = 20_000;

export interface PayMongoRefundInput {
  paymentId: string;
  amount: number;
  /** Our own reference. It is how an unclear attempt is recognised later. */
  reference: string;
}

export class PayMongoApiError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "PayMongoApiError";
  }
}

export function payMongoBasicAuthorization(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

function normalizePayment(entry: unknown): PayMongoPaymentRecord {
  const payment = asRecord(entry);
  const attributes = asRecord(payment.attributes);
  return {
    id: String(payment.id || ""),
    amount: Number(attributes.amount),
    currency: String(attributes.currency || "PHP"),
    status: String(attributes.status || "")
  };
}

export function normalizeRefund(entry: unknown): PayMongoRefundRecord {
  const refund = asRecord(entry);
  const attributes = asRecord(refund.attributes);
  return {
    id: String(refund.id || ""),
    amount: Number(attributes.amount),
    status: String(attributes.status || "").toLowerCase(),
    reference: String(asRecord(attributes.metadata).reference || attributes.notes || "")
  };
}

export function normalizeCheckout(payload: Record<string, unknown> | null): PayMongoCheckoutRecord {
  const data = asRecord(payload?.data);
  const attributes = asRecord(data.attributes);
  const payments = Array.isArray(attributes.payments) ? attributes.payments.map(normalizePayment) : [];
  return {
    id: String(data.id || ""),
    status: String(attributes.status || ""),
    referenceNumber: String(attributes.reference_number || ""),
    checkoutUrl: String(attributes.checkout_url || ""),
    payments
  };
}

export class PayMongoClient {
  constructor(
    private config: Pick<PayMongoEnvironmentConfig, "baseUrl" | "secretKey">,
    private fetchImpl: typeof fetch = fetch
  ) {}

  async createCheckout(input: PayMongoCheckoutCreateInput): Promise<PayMongoCheckoutSession> {
    const billing = input.billing?.name || input.billing?.email
      ? {
          ...(input.billing.name ? { name: input.billing.name } : {}),
          ...(input.billing.email ? { email: input.billing.email } : {})
        }
      : undefined;
    const payload = await this.request("/v2/checkout_sessions", {
      method: "POST",
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: input.lineItems,
            payment_method_types: [...PAYMONGO_PAYMENT_METHOD_TYPES],
            success_url: input.successUrl,
            cancel_url: input.cancelUrl,
            reference_number: input.referenceNumber,
            description: input.description,
            metadata: input.metadata,
            send_email_receipt: false,
            show_description: true,
            show_line_items: true,
            ...(billing ? { billing } : {})
          }
        }
      })
    });
    const session = normalizeCheckout(payload);
    if (!session.id || !session.checkoutUrl) {
      throw new PayMongoApiError("PayMongo did not return a checkout session", 502);
    }
    return { checkoutId: session.id, checkoutUrl: session.checkoutUrl };
  }

  async retrieveCheckout(checkoutId: string): Promise<PayMongoCheckoutRecord> {
    const payload = await this.request(`/v1/checkout_sessions/${encodeURIComponent(checkoutId)}`, { method: "GET" });
    const record = normalizeCheckout(payload);
    if (!record.id) record.id = checkoutId;
    return record;
  }

  /** Closes an unpaid checkout page so it can no longer take money. */
  async expireCheckout(checkoutId: string): Promise<void> {
    await this.request(`/v1/checkout_sessions/${encodeURIComponent(checkoutId)}/expire`, { method: "POST" });
  }

  async createRefund(input: PayMongoRefundInput): Promise<PayMongoRefundRecord> {
    const payload = await this.request("/v1/refunds", {
      method: "POST",
      body: JSON.stringify({
        data: {
          attributes: {
            amount: input.amount,
            payment_id: input.paymentId,
            reason: "requested_by_customer",
            notes: input.reference,
            metadata: { reference: input.reference }
          }
        }
      })
    });
    return normalizeRefund(asRecord(payload).data);
  }

  async retrieveRefund(refundId: string): Promise<PayMongoRefundRecord> {
    const payload = await this.request(`/v1/refunds/${encodeURIComponent(refundId)}`, { method: "GET" });
    return normalizeRefund(asRecord(payload).data);
  }

  /** Every refund PayMongo holds for a payment, or null when its answer doesn't say. */
  async listPaymentRefunds(paymentId: string): Promise<PayMongoRefundRecord[] | null> {
    const payload = await this.request(`/v1/payments/${encodeURIComponent(paymentId)}`, { method: "GET" });
    const { refunds } = asRecord(asRecord(asRecord(payload).data).attributes);
    return Array.isArray(refunds) ? refunds.map(normalizeRefund) : null;
  }

  /** `missingEvents` lists refund events an older webhook doesn't have. Adding them is done in PayMongo's dashboard. */
  async ensurePaidWebhook(
    callbackUrl: string
  ): Promise<{ created: boolean; secretKey: string; missingEvents: string[] }> {
    const ours = (await this.listWebhooks()).filter((hook) => hook.url === callbackUrl);
    if (ours.some((hook) => hook.events.includes(PAYMONGO_CHECKOUT_PAID_EVENT))) {
      const missingEvents = PAYMONGO_REFUND_EVENTS.filter((event) => !ours.some((hook) => hook.events.includes(event)));
      return { created: false, secretKey: "", missingEvents };
    }

    const payload = await this.request("/v1/webhooks", {
      method: "POST",
      body: JSON.stringify({
        data: {
          attributes: {
            url: callbackUrl,
            events: [PAYMONGO_CHECKOUT_PAID_EVENT, ...PAYMONGO_REFUND_EVENTS]
          }
        }
      })
    });
    const data = asRecord(payload?.data);
    const attributes = asRecord(data.attributes);
    return { created: true, secretKey: String(attributes.secret_key || ""), missingEvents: [] };
  }

  private async listWebhooks(): Promise<PayMongoWebhookRegistration[]> {
    const payload = await this.request("/v1/webhooks", { method: "GET" });
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return rows.map((entry) => {
      const webhook = asRecord(entry);
      const attributes = asRecord(webhook.attributes);
      return {
        url: String(attributes.url || ""),
        events: Array.isArray(attributes.events) ? attributes.events.map((event) => String(event)) : [],
        secretKey: typeof attributes.secret_key === "string" ? attributes.secret_key : undefined
      };
    });
  }

  private async request(
    path: string,
    init: { method: string; body?: string }
  ): Promise<Record<string, unknown> | null> {
    if (!this.config.secretKey) {
      throw new PayMongoApiError("PayMongo secret key is not configured", 503);
    }

    const response = await this.fetchImpl(`${this.config.baseUrl}${path}`, {
      method: init.method,
      headers: {
        Accept: "application/json",
        Authorization: payMongoBasicAuthorization(this.config.secretKey),
        ...(init.body ? { "Content-Type": "application/json" } : {})
      },
      body: init.body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });

    const text = await response.text();
    let payload: Record<string, unknown> | null = null;
    if (text) {
      try {
        payload = JSON.parse(text) as Record<string, unknown>;
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const errors = payload && Array.isArray(payload.errors) ? payload.errors : [];
      const first = asRecord(errors[0]);
      const detail = typeof first.detail === "string" ? first.detail : "";
      const message =
        detail ||
        (payload && typeof payload.message === "string" && payload.message) ||
        `PayMongo request failed (${response.status})`;
      throw new PayMongoApiError(message, response.status);
    }

    return payload;
  }
}
