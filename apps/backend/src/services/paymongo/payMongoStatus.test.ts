import { describe, expect, it } from "vitest";
import {
  lineAmounts,
  lineItemCentavos,
  paidPayment,
  pesosToCentavos,
  readWebhookCheckout,
  sameIdSet,
  settlementFromRecord
} from "./payMongoStatus";

describe("paymongo checkout status", () => {
  it("treats a paid PHP payment as settled and an active session as pending", () => {
    expect(
      settlementFromRecord({
        id: "cs_1",
        status: "active",
        referenceNumber: "crabc",
        checkoutUrl: "https://checkout.paymongo.com/cs_1",
        payments: [{ id: "pay_1", amount: 150000, currency: "PHP", status: "paid" }]
      })
    ).toBe("PAID");
    expect(
      settlementFromRecord({
        id: "cs_1",
        status: "active",
        referenceNumber: "crabc",
        checkoutUrl: "",
        payments: []
      })
    ).toBe("PENDING");
    expect(
      settlementFromRecord({
        id: "cs_1",
        status: "expired",
        referenceNumber: "crabc",
        checkoutUrl: "",
        payments: []
      })
    ).toBe("EXPIRED");
  });

  it("reads the paid payment and converts pesos to centavos", () => {
    const paid = paidPayment({
      id: "cs_1",
      status: "active",
      referenceNumber: "crabc",
      checkoutUrl: "",
      payments: [
        { id: "pay_failed", amount: 150000, currency: "PHP", status: "failed" },
        { id: "pay_1", amount: 150000, currency: "php", status: "paid" }
      ]
    });
    expect(paid?.id).toBe("pay_1");
    expect(pesosToCentavos(1500)).toBe(150000);
    expect(pesosToCentavos(29)).toBe(2900);
  });

  it("keeps checkout line items equal to the charged total", () => {
    const lines = lineAmounts([10.2, 10.1]);
    expect(lines).toEqual([10.2, 10.1]);
    expect(lineItemCentavos([1500])).toEqual([150000]);
    expect(lineItemCentavos(lines).reduce((sum, value) => sum + value, 0)).toBe(pesosToCentavos(20.3));
  });

  it("reads the checkout session out of a PayMongo webhook envelope", () => {
    expect(
      readWebhookCheckout({
        data: {
          id: "evt_1",
          attributes: {
            type: "checkout_session.payment.paid",
            data: {
              id: "cs_1",
              attributes: { reference_number: "crabc" }
            }
          }
        }
      })
    ).toEqual({ sessionId: "cs_1", referenceNumber: "crabc" });
  });

  it("matches reservation id sets regardless of order", () => {
    expect(sameIdSet([2, "1"], [1, 2])).toBe(true);
    expect(sameIdSet([1], [1, 2])).toBe(false);
  });
});
