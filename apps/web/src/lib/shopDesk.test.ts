import { describe, expect, it } from "vitest";

import { groupRentals, isForToday, jobsFor, rackBars, shortName } from "./shopDesk";
import type { ReservationStatus } from "./reservationStatus";
import type { ShopReservation } from "./vendor";

const TODAY = "2027-01-22";
const FEE = 0.1;

function booking(status: ReservationStatus, extra: Partial<ShopReservation> = {}) {
  return {
    id: 1,
    status,
    start_date: "2027-01-22",
    end_date: "2027-01-24",
    total_price: 1740,
    deposit_amount: 500,
    User: { id: 4, name: "Marco Polo Reyes" },
    items: [{ costume_id: 4, Costume: { id: 4, name: "Deadpool" } }],
    fulfillment: { outbound_method: "DELIVERY", outbound_fee: 120, return_fee: 120 },
    ...extra
  } as unknown as ShopReservation;
}

const receipt = { id: 9, status: "PENDING", provider: "MANUAL", payment_purpose: "INITIAL_RESERVATION", amount: 2240, proof_url: "/x" };

describe("what a shop has to do", () => {
  it("asks for a yes or no and takes the fee off the rental, never the courier", () => {
    const [job] = jobsFor(booking("PENDING_VENDOR_REVIEW"), FEE, TODAY);
    expect(job.kind).toBe("decide");
    expect(job.title).toBe("Marco wants Deadpool");
    expect(job.lead).toBe("For Sat 23 January. Paid ₱2,240 with the deposit. You keep ₱1,350 of the ₱1,500 rental.");
  });

  it("asks to check a receipt, but never a PayMongo payment", () => {
    const paid = (payment: object) => jobsFor(booking("PENDING_PAYMENT", { payments: [payment] as never }), FEE, TODAY);
    expect(paid(receipt)[0]).toMatchObject({ kind: "receipt", payment: { id: 9 } });
    expect(paid({ ...receipt, provider: "PAYMONGO" })).toEqual([]);
    expect(paid({ ...receipt, status: "REJECTED" })).toEqual([]);
  });

  it("only puts packing on today's list when it is close", () => {
    const now = jobsFor(booking("CONFIRMED"), FEE, TODAY)[0];
    expect(now.lead).toBe("Marco wears it tomorrow. Take a snap of everything in the box first.");
    expect(isForToday(now, TODAY)).toBe(true);
    const later = jobsFor(booking("CONFIRMED", { start_date: "2027-01-29", end_date: "2027-01-31" }), FEE, TODAY)[0];
    expect(isForToday(later, TODAY)).toBe(false);
  });

  it("adds a refund only when the shop holds the money", () => {
    const refund = { id: 3, method: "SHOP", status: "NEEDS_ACTION", purpose: "BOOKING", amount: 2240 };
    const jobs = (extra: object) => jobsFor(booking("CANCELLED", { refunds: [{ ...refund, ...extra }] as never }), FEE, TODAY);
    expect(jobs({})[0].title).toBe("Send Marco ₱2,240 back");
    expect(jobs({ method: "PAYMONGO" })).toEqual([]);
    expect(jobs({ status: "SENT" })).toEqual([]);
    expect(jobs({ sent_at: "2027-01-21T01:00:00Z" })[0].lead).toContain("can't see it yet");
  });

  it("leaves a disputed return to SnapCos", () => {
    expect(jobsFor(booking("RETURNED", { disputes: [{ id: 1, status: "OPEN" }] }), FEE, TODAY)).toEqual([]);
  });

  it("lists every booking once, except ones still in a cart", () => {
    const list = [booking("CART", { id: 1 }), booking("CONFIRMED", { id: 2 }), booking("WITH_RENTER", { id: 3 }), booking("COMPLETED", { id: 4 })];
    const { todo, going, past } = groupRentals(list, FEE, TODAY);
    expect([todo.map((job) => job.reservation.id), going.map((row) => row.id), past.map((row) => row.id)]).toEqual([[2], [3], [4]]);
  });
});

describe("the two week rack", () => {
  it("cuts bars at the edges and gives overlapping bookings their own lane", () => {
    const bars = rackBars(
      4,
      [
        booking("WITH_RENTER", { id: 1, start_date: "2027-01-20", end_date: "2027-01-23" }),
        booking("PENDING_VENDOR_REVIEW", { id: 2, start_date: "2027-01-23", end_date: "2027-01-25" }),
        booking("CONFIRMED", { id: 3, start_date: "2027-01-24", end_date: "2027-02-20" }),
        booking("COMPLETED", { id: 4 }),
        booking("CONFIRMED", { id: 5, start_date: "2027-03-01", end_date: "2027-03-03" })
      ],
      14,
      TODAY
    );
    expect(bars.map(({ id, from, span, lane, waiting }) => [id, from, span, lane, waiting])).toEqual([
      [1, 0, 2, 0, false],
      [2, 1, 3, 1, true],
      [3, 2, 12, 0, false]
    ]);
  });
});

describe("names on a shop screen", () => {
  it("shortens the surname", () => {
    expect(shortName("Marco Polo Reyes")).toBe("Marco R.");
    expect(shortName("Bea")).toBe("Bea");
    expect(shortName(null)).toBe("The renter");
  });
});
