import { describe, expect, it } from "vitest";
import { cartHousePayState } from "./cart";
import type { ReservationWithItems } from "./account";

function draftLook(id: number): ReservationWithItems {
  return {
    id,
    status: "CART",
    total_price: 0,
    items: [{ id, subtotal: 0, Costume: { owner_id: 2 } }]
  } as unknown as ReservationWithItems;
}

describe("cartHousePayState", () => {
  it("counts looks that still need dates instead of pricing them at zero", () => {
    const look = draftLook(1);
    const state = cartHousePayState([look], []);
    expect(state.lookCount).toBe(1);
    expect(state.priced).toBe(false);
    expect(state.payableCount).toBe(0);
  });
});
