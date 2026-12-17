import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { PAYMONGO_SIGNATURE_TOLERANCE_SECONDS, verifyPayMongoSignature } from "./payMongoWebhookAuth";

function header(rawBody: string, secret: string, timestamp: number, mode: "test" | "live") {
  const digest = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return mode === "live" ? `t=${timestamp},te=,li=${digest}` : `t=${timestamp},te=${digest},li=`;
}

describe("paymongo webhook signature", () => {
  const secret = "whsk_test";
  const rawBody = '{"data":{"id":"evt_1"}}';
  const now = 1_700_000_000;

  it("accepts a test-mode signature", () => {
    expect(
      verifyPayMongoSignature({
        header: header(rawBody, secret, now, "test"),
        rawBody,
        secret,
        mode: "test",
        nowSeconds: now
      })
    ).toBe(true);
  });

  it("accepts a live-mode signature from li", () => {
    expect(
      verifyPayMongoSignature({
        header: header(rawBody, secret, now, "live"),
        rawBody,
        secret,
        mode: "live",
        nowSeconds: now
      })
    ).toBe(true);
  });

  it("rejects a bad signature", () => {
    expect(
      verifyPayMongoSignature({
        header: `t=${now},te=deadbeef,li=`,
        rawBody,
        secret,
        mode: "test",
        nowSeconds: now
      })
    ).toBe(false);
  });

  it("rejects a timestamp older than 5 minutes", () => {
    const issuedAt = now - PAYMONGO_SIGNATURE_TOLERANCE_SECONDS - 1;
    expect(
      verifyPayMongoSignature({
        header: header(rawBody, secret, issuedAt, "test"),
        rawBody,
        secret,
        mode: "test",
        nowSeconds: now
      })
    ).toBe(false);
  });
});
