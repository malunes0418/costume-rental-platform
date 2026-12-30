import { describe, expect, it, vi } from "vitest";
import { PayMongoClient, payMongoBasicAuthorization } from "./PayMongoClient";

const config = {
  baseUrl: "https://api.paymongo.com",
  secretKey: "sk_test_secret"
};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body)
  } as Response;
}

describe("PayMongoClient", () => {
  it("creates a v2 checkout session with the secret key", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        data: {
          id: "cs_1",
          attributes: { checkout_url: "https://checkout.paymongo.com/cs_1" }
        }
      })
    );
    const client = new PayMongoClient(config, fetchImpl);

    const session = await client.createCheckout({
      lineItems: [{ name: "Elsa Gown", amount: 150000, currency: "PHP", quantity: 1 }],
      successUrl: "https://app.example/success",
      cancelUrl: "https://app.example/cancel",
      referenceNumber: "crabc",
      description: "Costume rental",
      metadata: { purpose: "rental" }
    });

    expect(session).toEqual({
      checkoutId: "cs_1",
      checkoutUrl: "https://checkout.paymongo.com/cs_1"
    });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.paymongo.com/v2/checkout_sessions");
    expect((init.headers as Record<string, string>).Authorization).toBe(payMongoBasicAuthorization("sk_test_secret"));
    const body = JSON.parse(String(init.body));
    expect(body.data.attributes.payment_method_types).toEqual(["card", "gcash", "paymaya", "grab_pay", "qrph"]);
    expect(body.data.attributes.line_items[0].amount).toBe(150000);
  });

  it("retrieves a checkout session with the secret key", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        data: {
          id: "cs_1",
          attributes: {
            status: "active",
            reference_number: "crabc",
            payments: [{ id: "pay_1", attributes: { amount: 150000, currency: "PHP", status: "paid" } }]
          }
        }
      })
    );
    const client = new PayMongoClient(config, fetchImpl);

    const record = await client.retrieveCheckout("cs_1");

    expect(record.payments[0]?.status).toBe("paid");
    expect(record.referenceNumber).toBe("crabc");
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.paymongo.com/v1/checkout_sessions/cs_1");
    expect((init.headers as Record<string, string>).Authorization).toBe(payMongoBasicAuthorization("sk_test_secret"));
  });

  it("registers the paid webhook when the URL is missing and returns the signing secret", async () => {
    const callbackUrl = "https://api.example.com/api/webhooks/paymongo";
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "GET") {
        return jsonResponse({ data: [] });
      }
      return jsonResponse({
        data: { id: "hook_1", attributes: { secret_key: "whsk_new", url: callbackUrl, events: ["checkout_session.payment.paid"] } }
      });
    });
    const client = new PayMongoClient(config, fetchImpl);

    const result = await client.ensurePaidWebhook(callbackUrl);

    expect(result).toEqual({ created: true, secretKey: "whsk_new", missingEvents: [] });
    const posts = fetchImpl.mock.calls.filter((call) => (call[1] as RequestInit).method === "POST");
    expect(posts[0]?.[0]).toBe("https://api.paymongo.com/v1/webhooks");
    expect(JSON.parse(String((posts[0]?.[1] as RequestInit).body)).data.attributes.events).toEqual([
      "checkout_session.payment.paid",
      "payment.refunded",
      "payment.refund.updated"
    ]);
  });

  it("does not create a webhook that already points at this URL", async () => {
    const callbackUrl = "https://api.example.com/api/webhooks/paymongo";
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        data: [{ attributes: { url: callbackUrl, events: ["checkout_session.payment.paid"] } }]
      })
    );
    const client = new PayMongoClient(config, fetchImpl);

    const result = await client.ensurePaidWebhook(callbackUrl);

    expect(result).toEqual({
      created: false,
      secretKey: "",
      missingEvents: ["payment.refunded", "payment.refund.updated"]
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
