import { describe, expect, it } from "vitest";
import {
  lineAmounts,
  moneyEquals,
  readMayaMoney,
  sameIdSet,
  settlementFromRecord,
  splitBuyerName
} from "./mayaStatus";

describe("maya checkout status", () => {
  it("treats PAYMENT_SUCCESS as paid and ignores a COMPLETED checkout with no payment status", () => {
    expect(settlementFromRecord({ paymentStatus: "PAYMENT_SUCCESS", status: "COMPLETED" })).toBe("PAID");
    expect(settlementFromRecord({ status: "COMPLETED" })).toBe("PENDING");
    expect(
      settlementFromRecord({ status: "COMPLETED", receiptNumber: "rcpt_1", totalAmount: { value: "229.00", currency: "PHP" } })
    ).toBe("PAID");
    expect(settlementFromRecord({ status: "COMPLETED", paymentDetails: { paymentAt: "2026-12-14T07:54:00.000Z" } })).toBe(
      "PAID"
    );
    expect(settlementFromRecord({ paymentStatus: "PAYMENT_FAILED" })).toBe("FAILED");
    expect(settlementFromRecord({ paymentStatus: "PAYMENT_EXPIRED" })).toBe("EXPIRED");
    expect(settlementFromRecord({ status: "PAYMENT_CANCELLED" })).toBe("CANCELLED");
  });

  it("reads the charged amount and currency from Maya's totalAmount", () => {
    expect(readMayaMoney({ totalAmount: { value: "1500.00", currency: "php" } })).toEqual({
      amount: 1500,
      currency: "PHP"
    });
    expect(readMayaMoney({ totalAmount: { amount: "20", currency: "PHP" } })).toEqual({
      amount: 20,
      currency: "PHP"
    });
    expect(moneyEquals(1500, 1500.004)).toBe(true);
    expect(moneyEquals(1500, 1501)).toBe(false);
  });

  it("keeps checkout line items equal to the charged total", () => {
    const lines = lineAmounts([10.2, 10.1]);
    expect(lines).toEqual([10.2, 10.1]);
    expect(lineAmounts([1500])).toEqual([1500]);
  });

  it("splits a buyer name into Maya's first and last name fields", () => {
    expect(splitBuyerName("Juan Dela Cruz")).toEqual({ firstName: "Juan", lastName: "Dela Cruz" });
    expect(splitBuyerName("Madonna")).toEqual({ firstName: "Madonna", lastName: "Customer" });
    expect(splitBuyerName("  ")).toEqual({ firstName: "SnapCos", lastName: "Customer" });
  });

  it("matches reservation id sets regardless of order", () => {
    expect(sameIdSet([2, "1"], [1, 2])).toBe(true);
    expect(sameIdSet([1], [1, 2])).toBe(false);
  });
});
