import { describe, expect, it, vi } from "vitest";
import { MayaClient, mayaBasicAuthorization } from "./MayaClient";

const config = {
  baseUrl: "https://pg-sandbox.paymaya.com",
  publicKey: "pk-test",
  secretKey: "sk-test"
};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body)
  } as Response;
}

describe("MayaClient", () => {
  it("creates a checkout with the public key", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ checkoutId: "chk_1", redirectUrl: "https://payments.maya.ph/checkout?id=chk_1" }));
    const client = new MayaClient(config, fetchImpl);

    const session = await client.createCheckout({ totalAmount: { value: 100, currency: "PHP" } });

    expect(session).toEqual({
      checkoutId: "chk_1",
      redirectUrl: "https://payments.maya.ph/checkout?id=chk_1"
    });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://pg-sandbox.paymaya.com/checkout/v1/checkouts");
    expect((init.headers as Record<string, string>).Authorization).toBe(mayaBasicAuthorization("pk-test"));
  });

  it("retrieves a checkout with the secret key", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        id: "chk_1",
        paymentStatus: "PAYMENT_SUCCESS",
        requestReferenceNumber: "crabc",
        totalAmount: { value: "100.00", currency: "PHP" }
      })
    );
    const client = new MayaClient(config, fetchImpl);

    const record = await client.retrieveCheckout("chk_1");

    expect(record.paymentStatus).toBe("PAYMENT_SUCCESS");
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://pg-sandbox.paymaya.com/checkout/v1/checkouts/chk_1");
    expect((init.headers as Record<string, string>).Authorization).toBe(mayaBasicAuthorization("sk-test"));
  });

  it("registers only webhook events that are not already pointed at this URL", async () => {
    const callbackUrl = "https://api.example.com/api/webhooks/maya/token";
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "GET") {
        return jsonResponse([{ name: "PAYMENT_SUCCESS", callbackUrl }]);
      }
      return jsonResponse({ id: "wh_1" });
    });
    const client = new MayaClient(config, fetchImpl);

    await client.ensureWebhooks(callbackUrl);

    const gets = fetchImpl.mock.calls.filter((call) => (call[1] as RequestInit).method === "GET");
    expect(gets[0]?.[0]).toBe("https://pg-sandbox.paymaya.com/checkout/v1/webhooks");
    const posts = fetchImpl.mock.calls.filter((call) => (call[1] as RequestInit).method === "POST");
    expect(posts).toHaveLength(3);
    expect(posts[0]?.[0]).toBe("https://pg-sandbox.paymaya.com/checkout/v1/webhooks");
    const names = posts.map((call) => JSON.parse(String((call[1] as RequestInit).body)).name);
    expect(names).toEqual(["PAYMENT_FAILED", "PAYMENT_EXPIRED", "PAYMENT_CANCELLED"]);
  });
});
