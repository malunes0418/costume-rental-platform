import { describe, expect, it } from "vitest";
import {
  addIsoDays,
  assertNotInPast,
  eachIsoDay,
  isIsoDate,
  manilaToday,
  parseIsoDate,
  rentalWindowForWearDate
} from "./rentalDates";

describe("rental dates", () => {
  it("uses the Manila calendar day even when the server is on UTC", () => {
    expect(manilaToday(new Date("2027-01-22T15:59:00Z"))).toBe("2027-01-22");
    expect(manilaToday(new Date("2027-01-22T16:00:00Z"))).toBe("2027-01-23");
  });

  it("arrives the day before and goes back the day after, across a month end", () => {
    expect(rentalWindowForWearDate("2027-01-31")).toEqual({ startDate: "2027-01-30", endDate: "2027-02-01" });
    expect(rentalWindowForWearDate("2027-01-31", "2027-02-02")).toEqual({
      startDate: "2027-01-30",
      endDate: "2027-02-03"
    });
    expect(() => rentalWindowForWearDate("2027-01-31", "2027-01-30")).toThrow("before the first");
  });

  it("rejects days that do not exist", () => {
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("2027-1-3")).toBe(false);
    expect(() => parseIsoDate("soon", "Wear date")).toThrow("Wear date must be a valid date");
  });

  it("keeps the named day of a longer timestamp", () => {
    expect(parseIsoDate("2027-01-23T00:00:00.000Z")).toBe("2027-01-23");
  });

  it("lists days inclusively", () => {
    expect(eachIsoDay("2027-02-27", "2027-03-01")).toEqual(["2027-02-27", "2027-02-28", "2027-03-01"]);
    expect(addIsoDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("refuses dates before today in Manila", () => {
    const now = new Date("2027-01-22T17:00:00Z");
    expect(() => assertNotInPast("2027-01-22", now)).toThrow("already passed");
    expect(() => assertNotInPast("2027-01-23", now)).not.toThrow();
  });
});
