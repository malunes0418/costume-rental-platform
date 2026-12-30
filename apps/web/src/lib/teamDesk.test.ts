import { describe, expect, it } from "vitest";

import type { AdminRefund } from "./admin";
import type { Dispute } from "./disputes";
import { auditTitle, decisionLines, disputeAsk, queueCounts, readPesos, refundStory, teamLabel, teamMoves } from "./teamDesk";

const refund = (change: Partial<AdminRefund>): AdminRefund => ({
  id: 1,
  payment_id: 2,
  reservation_id: 3,
  purpose: "DEPOSIT",
  amount: 500,
  method: "PAYMONGO",
  status: "NEEDS_ACTION",
  costume_name: "Raiden Shogun",
  renter: { id: 4, name: "Charlie" },
  shop: { id: 5, name: "Alice's Wardrobe" },
  paymongo_payment_id: null,
  created_at: "2026-12-30T01:00:00Z",
  ...change
});

const booking = (change: Partial<Dispute["booking"]>): Pick<Dispute, "booking"> => ({
  booking: {
    id: 3,
    status: "RETURNED",
    start_date: null,
    end_date: null,
    total_price: 200,
    deposit_amount: 500,
    deposit_status: "HELD",
    checkout_method: "PAYMONGO",
    ...change
  }
});

describe("queueCounts", () => {
  it("adds reports to flagged costumes, and shops to pay to payouts", () => {
    const counts = queueCounts({
      queues: {
        pendingVendors: 1,
        flaggedCostumes: 2,
        openReports: 3,
        openDisputes: 4,
        pendingPayouts: 5,
        shopsToPay: 6,
        refundsToCheck: 7
      },
      week: { rentalsRunning: 0, newBookings: 0, newCostumes: 0 }
    });
    expect(counts).toEqual({ shops: 1, costumes: 5, disputes: 4, refunds: 7, payouts: 11 });
  });
});

describe("refundStory", () => {
  it("lets the team retry or hand-send a stuck PayMongo refund", () => {
    const story = refundStory(refund({ failure_reason: "Not refundable" }));
    expect(story).toMatchObject({ canRetry: true, canSettle: true, news: "Not refundable" });
  });

  it("never offers PayMongo for a refund the shop sends", () => {
    const waiting = refundStory(refund({ method: "SHOP" }));
    expect(waiting).toMatchObject({ canRetry: false, canSettle: true });
    expect(waiting.news).toContain("hasn't sent it yet");
    expect(refundStory(refund({ method: "SHOP", sent_at: "2026-12-30T02:00:00Z" })).news).toContain("hasn't arrived");
  });

  it("offers nothing once the money moved or is moving", () => {
    for (const status of ["SUCCEEDED", "PROCESSING", "PENDING"] as const) {
      expect(refundStory(refund({ status }))).toMatchObject({ canRetry: false, canSettle: false });
    }
  });
});

describe("deciding a dispute", () => {
  it("only splits a deposit somebody still holds", () => {
    expect(disputeAsk(booking({}))).toEqual({ deposit: 500, rental: 200, canEnd: false });
    expect(disputeAsk(booking({ deposit_status: "RETURNED" })).deposit).toBe(0);
    expect(disputeAsk(booking({ status: "WITH_RENTER" })).canEnd).toBe(true);
  });

  it("reads money boxes", () => {
    expect(readPesos("", 500)).toBe(0);
    expect(readPesos("120.505", 500)).toBe(120.51);
    expect(readPesos("501", 500)).toBeNull();
    expect(readPesos("-1", 500)).toBeNull();
    expect(readPesos("lots", 500)).toBeNull();
  });

  it("says where every peso goes", () => {
    const names = { renter: "Charlie", shop: "Alice's Wardrobe" };
    expect(decisionLines({ deposit: 500, end: true, toShop: 200, rental: 50 }, names)).toEqual([
      "Alice's Wardrobe gets ₱200 of the deposit.",
      "₱300 of the deposit goes back to Charlie.",
      "Charlie gets ₱50 of the rental back.",
      "The booking finishes."
    ]);
    expect(decisionLines({ deposit: 500, end: false, toShop: 0, rental: 0 }, names)).toEqual([
      "No money moves.",
      "The booking carries on."
    ]);
  });
});

describe("the rest", () => {
  it("shows an open problem before the booking's own status", () => {
    expect(teamLabel({ status: "WITH_RENTER", disputes: [{ id: 1, subject: "Torn", status: "OPEN" }] }).label).toBe("Problem reported");
    expect(teamLabel({ status: "CONFIRMED" }).label).toBe("Shop is packing it");
  });

  it("can't cancel once the renter has the costume, or move a finished booking", () => {
    expect(teamMoves("WITH_RENTER").some((move) => move.to === "CANCELLED")).toBe(false);
    expect(teamMoves("COMPLETED")).toEqual([]);
    expect(teamMoves("RETURNED").map((move) => move.to)).toEqual(["COMPLETED"]);
    expect(teamMoves("RETURNED", true)).toEqual([]);
  });

  it("names actions it doesn't know in plain words", () => {
    expect(auditTitle({ action: "dispute.decide", entity_id: 4, entity_type: "dispute" })).toBe("Decided dispute 4");
    expect(auditTitle({ action: "coupon.add", entity_id: 2, entity_type: "coupon_code" })).toBe("coupon add, coupon code 2");
  });
});
