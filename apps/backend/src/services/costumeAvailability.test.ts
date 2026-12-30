import { describe, expect, it, vi } from "vitest";

vi.mock("../models/Reservation", () => ({ Reservation: { findAll: vi.fn() } }));
vi.mock("../models/ReservationItem", () => ({ ReservationItem: {} }));

import { countBookedByDay, freeDuringSql, peakBooked } from "./costumeAvailability";

const booking = (start_date: string, end_date: string, quantity = 1) => ({
  start_date,
  end_date,
  items: [{ quantity }]
});

describe("costume availability", () => {
  it("counts copies per day instead of adding bookings that never overlap", () => {
    const booked = countBookedByDay(
      [booking("2027-01-01", "2027-01-03"), booking("2027-01-05", "2027-01-07")],
      "2027-01-01",
      "2027-01-07"
    );
    expect(peakBooked(booked)).toBe(1);
    expect(booked.get("2027-01-04")).toBe(0);
  });

  it("adds bookings that share a day", () => {
    const booked = countBookedByDay(
      [booking("2027-01-01", "2027-01-03", 2), booking("2027-01-03", "2027-01-05")],
      "2027-01-02",
      "2027-01-04"
    );
    expect([...booked.values()]).toEqual([2, 3, 1]);
  });

  it("ignores cart rows without dates", () => {
    expect(
      peakBooked(countBookedByDay([{ start_date: null, end_date: null, items: [{ quantity: 1 }] }], "2027-01-01", "2027-01-02"))
    ).toBe(0);
  });

  it("checks every day of the window and refuses anything that is not a date", () => {
    const sql = freeDuringSql("2027-01-22", "2027-01-24");
    expect(sql.match(/SUM\(ri\.quantity\)/g)).toHaveLength(3);
    expect(sql).not.toContain("'CART'");
    expect(() => freeDuringSql("2027-01-22' OR 1=1 --", "2027-01-24")).toThrow("Dates must be valid");
  });
});
