import { describe, expect, it } from "vitest";

import type { Payment, ReservationWithItems } from "./account";
import { countWord, rentalDays, shopBill, shopCarts } from "./cart";

function look(id: number, extra: Partial<ReservationWithItems> = {}): ReservationWithItems {
  return {
    id,
    user_id: 1,
    status: "CART",
    start_date: null,
    end_date: null,
    total_price: 0,
    currency: "PHP",
    items: [{ id, subtotal: 0, Costume: { id, owner_id: 2, owner: { id: 2, name: "Ana" } } }],
    ...extra
  } as unknown as ReservationWithItems;
}

const booked = {
  start_date: "2027-01-22",
  end_date: "2027-01-24",
  total_price: 690,
  deposit_amount: 500,
  fulfillment: { outbound_fee: 120, return_fee: 120 }
} as unknown as Partial<ReservationWithItems>;

describe("the cart", () => {
  it("lists a look that still needs a day instead of pricing it at zero", () => {
    const bill = shopBill([look(1)]);
    expect(bill.waiting).toHaveLength(1);
    expect(bill.ready).toHaveLength(0);
    expect(bill.total).toBe(0);
  });

  it("splits the bill into rental, courier and deposit", () => {
    expect(shopBill([look(1, booked), look(2)])).toMatchObject({
      rental: 450,
      courier: 240,
      deposit: 500,
      total: 1190
    });
    expect(rentalDays(look(1, booked))).toBe(3);
  });

  it("keeps unpaid bookings until a receipt is sent", () => {
    const unpaid = look(3, { ...booked, status: "PENDING_PAYMENT" });
    const payment = (extra: Partial<Payment>) => ({ id: 1, reservation_ids: [3], ...extra }) as Payment;
    expect(shopCarts([unpaid])).toHaveLength(1);
    expect(shopCarts([unpaid], [payment({ status: "PENDING", provider: "PAYMONGO" })])).toHaveLength(1);
    expect(shopCarts([unpaid], [payment({ status: "REJECTED", provider: "MANUAL" })])).toHaveLength(1);
    expect(shopCarts([unpaid], [payment({ status: "PENDING", provider: "MANUAL" })])).toHaveLength(0);
  });

  it("counts in words", () => {
    expect(countWord(2, "look", "looks")).toBe("Two looks");
    expect(countWord(12, "look", "looks")).toBe("12 looks");
  });
});
