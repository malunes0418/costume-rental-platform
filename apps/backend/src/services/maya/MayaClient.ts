import type { MayaEnvironmentConfig } from "./mayaConfig";

export interface MayaCheckoutSession {
  checkoutId: string;
  redirectUrl: string;
}

export interface MayaCheckoutRecord {
  id?: string;
  checkoutId?: string;
  paymentStatus?: string;
  status?: string;
  requestReferenceNumber?: string;
  receiptNumber?: string;
  paymentDetails?: { paymentAt?: string | null } | null;
  totalAmount?: { value?: number | string; amount?: number | string; currency?: string };
  amount?: number | string;
  currency?: string;
}

export interface MayaWebhookRegistration {
  name?: string;
  callbackUrl?: string;
}

export const MAYA_WEBHOOK_EVENTS = [
  "PAYMENT_SUCCESS",
  "PAYMENT_FAILED",
  "PAYMENT_EXPIRED",
  "PAYMENT_CANCELLED"
] as const;

export class MayaApiError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "MayaApiError";
  }
}

export function mayaBasicAuthorization(apiKey: string): string {
  return `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;
}

export class MayaClient {
  constructor(
    private config: Pick<MayaEnvironmentConfig, "baseUrl" | "publicKey" | "secretKey">,
    private fetchImpl: typeof fetch = fetch
  ) {}

  async createCheckout(body: unknown): Promise<MayaCheckoutSession> {
    const payload = await this.request("/checkout/v1/checkouts", this.config.publicKey, {
      method: "POST",
      body: JSON.stringify(body)
    });
    const checkoutId = String(payload?.checkoutId || "");
    const redirectUrl = String(payload?.redirectUrl || "");
    if (!checkoutId || !redirectUrl) {
      throw new MayaApiError("Maya did not return a checkout session", 502);
    }
    return { checkoutId, redirectUrl };
  }

  async retrieveCheckout(checkoutId: string): Promise<MayaCheckoutRecord> {
    const payload = await this.request(
      `/checkout/v1/checkouts/${encodeURIComponent(checkoutId)}`,
      this.config.secretKey,
      { method: "GET" }
    );
    return (payload || {}) as MayaCheckoutRecord;
  }

  async ensureWebhooks(callbackUrl: string): Promise<void> {
    const existing = await this.listWebhooks();
    for (const name of MAYA_WEBHOOK_EVENTS) {
      const already = existing.some((hook) => hook.name === name && hook.callbackUrl === callbackUrl);
      if (already) continue;
      await this.request("/checkout/v1/webhooks", this.config.secretKey, {
        method: "POST",
        body: JSON.stringify({ name, callbackUrl })
      });
    }
  }

  private async listWebhooks(): Promise<MayaWebhookRegistration[]> {
    // Checkout keys can manage webhooks on /checkout/v1/webhooks.
    // /payments/v1/webhooks rejects those keys with "Invalid key scope".
    const payload = await this.request("/checkout/v1/webhooks", this.config.secretKey, { method: "GET" });
    if (Array.isArray(payload)) return payload as MayaWebhookRegistration[];
    if (payload && Array.isArray((payload as { data?: unknown }).data)) {
      return (payload as { data: MayaWebhookRegistration[] }).data;
    }
    return [];
  }

  private async request(
    path: string,
    apiKey: string,
    init: { method: string; body?: string }
  ): Promise<Record<string, unknown> | null> {
    if (!apiKey) {
      throw new MayaApiError("Maya API key is not configured", 503);
    }

    const response = await this.fetchImpl(`${this.config.baseUrl}${path}`, {
      method: init.method,
      headers: {
        Accept: "application/json",
        Authorization: mayaBasicAuthorization(apiKey),
        ...(init.body ? { "Content-Type": "application/json" } : {})
      },
      body: init.body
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
      const message =
        (payload && typeof payload.message === "string" && payload.message) ||
        `Maya request failed (${response.status})`;
      throw new MayaApiError(message, response.status);
    }

    return payload;
  }
}
