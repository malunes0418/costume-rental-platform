import { describe, expect, it } from "vitest";
import { amountDue, shopShare } from "./bookingMoney";

describe("booking money", () => {
  it("adds the deposit to what is due without touching the rental total", () => {
    expect(amountDue({ total_price: "1740.00", deposit_amount: "500.00" })).toBe(2240);
    expect(amountDue({ total_price: 1740 })).toBe(1740);
  });

  it("takes the fee from the rental only and passes the shop's own courier fee through", () => {
    expect(shopShare({ totalPrice: 1740, outboundFee: 120, returnFee: 120, feeRate: 0.1 })).toEqual({
      rental: 1500,
      extras: 0,
      courier: 240,
      platformCourier: 0,
      depositAward: 0,
      gross: 1740,
      fee: 150,
      net: 1590
    });
  });

  it("keeps back only the courier legs SnapCos paid for", () => {
    const share = shopShare({
      totalPrice: 1740,
      outboundFee: 120,
      returnFee: 120,
      snapCosCourier: { outbound: true, back: false },
      feeRate: 0.1
    });
    expect(share).toMatchObject({ courier: 120, platformCourier: 120, net: 1470 });
  });

  it("charges the fee on extras but never on a deposit award", () => {
    expect(shopShare({ totalPrice: 1000, extras: 200, depositAward: 300, feeRate: 0.1 })).toMatchObject({
      fee: 120,
      net: 1380
    });
  });

  it("lowers the fee when part of the rental is refunded, and never goes below zero", () => {
    expect(shopShare({ totalPrice: 1000, rentalRefund: 400, feeRate: 0.1 })).toMatchObject({ rental: 600, fee: 60, net: 540 });
    expect(shopShare({ totalPrice: 1000, rentalRefund: 5000, feeRate: 0.1 })).toMatchObject({ fee: 0, net: 0 });
    expect(shopShare({ totalPrice: 1240, outboundFee: 240, rentalRefund: 1100, feeRate: 0.1 })).toMatchObject({ net: 140 });
  });
});
