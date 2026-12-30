import { describe, expect, it } from "vitest";

import type { Payment, ReservationWithItems } from "./account";
import { rentalStory, sortRentals } from "./bookingStatus";
import type { ReservationStatus } from "./reservationStatus";

const TODAY = "2027-01-22";

function booking(status: ReservationStatus, extra: Partial<ReservationWithItems> = {}) {
  return {
    id: 1,
    status,
    start_date: "2027-01-22",
    end_date: "2027-01-24",
    total_price: 690,
    deposit_amount: 500,
    items: [{ costume_id: 4, Costume: { id: 4, name: "Iron Man", owner: { VendorProfile: { business_name: "Hero Hub" } } } }],
    ...extra
  } as unknown as ReservationWithItems;
}

const receipt = { id: 9, reservation_ids: [1], status: "PENDING", provider: "MANUAL", payment_purpose: "INITIAL_RESERVATION" } as Payment;

describe("what a rental says about itself", () => {
  it("says the costume arrives today and asks for a photo", () => {
    expect(rentalStory(booking("DELIVERY_SCHEDULED"), [], TODAY)).toMatchObject({
      title: "Today, Iron Man arrives.",
      move: "arrived"
    });
  });

  it("follows the wear day while the costume is with the renter", () => {
    const at = (today: string) => rentalStory(booking("WITH_RENTER"), [], today).title;
    expect(at("2027-01-22")).toBe("Tomorrow, you're Iron Man.");
    expect(at("2027-01-23")).toBe("Today, you're Iron Man.");
    expect(at("2027-01-24")).toBe("Time to send Iron Man back.");
    expect(at("2027-01-25")).toBe("Iron Man was due back yesterday.");
  });

  it("only asks for payment until a receipt is in", () => {
    expect(rentalStory(booking("PENDING_PAYMENT"), [], TODAY).move).toBe("pay");
    expect(rentalStory(booking("PENDING_PAYMENT"), [receipt], TODAY)).toMatchObject({
      move: null,
      title: "Hero Hub is checking your receipt."
    });
  });

  it("puts an open problem ahead of everything else", () => {
    const story = rentalStory(booking("RETURNED", { disputes: [{ id: 1, status: "OPEN" }] }), [], TODAY);
    expect(story.title).toBe("We're looking into Iron Man.");
    expect(story.move).toBeNull();
  });

  it("leads with what needs the renter and leaves carts out", () => {
    const { active, past } = sortRentals(
      [
        booking("PENDING_VENDOR_REVIEW", { id: 1 }),
        booking("DELIVERY_SCHEDULED", { id: 2 }),
        booking("COMPLETED", { id: 3 }),
        booking("CART", { id: 4 })
      ],
      [],
      TODAY
    );
    expect(active.map(({ id }) => id)).toEqual([2, 1]);
    expect(past.map(({ id }) => id)).toEqual([3]);
  });
});
