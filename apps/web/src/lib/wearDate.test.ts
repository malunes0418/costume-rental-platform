import { describe, expect, it } from "vitest";
import {
  addDays,
  earliestWearDate,
  formatWearDate,
  fromIsoDay,
  parseWearDate,
  rentalWindow,
  toIsoDay,
} from "./wearDate";

describe("wearDate", () => {
  it("accepts only real calendar days", () => {
    expect(parseWearDate("2027-02-13")).toBe("2027-02-13");
    expect(parseWearDate("2027-02-31")).toBeUndefined();
    expect(parseWearDate("13/02/2027")).toBeUndefined();
    expect(parseWearDate(null)).toBeUndefined();
  });

  it("books the day before through the day after", () => {
    expect(rentalWindow("2027-03-01")).toEqual({ startDate: "2027-02-28", endDate: "2027-03-02" });
  });

  it("crosses year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("starts from tomorrow", () => {
    expect(earliestWearDate(new Date(2026, 11, 31, 23, 30))).toBe("2027-01-01");
  });

  it("round-trips a local day", () => {
    expect(toIsoDay(fromIsoDay("2027-02-13"))).toBe("2027-02-13");
  });

  it("formats for headings and fields", () => {
    expect(formatWearDate("2027-02-13")).toBe("Saturday, 13 February");
    expect(formatWearDate("2027-02-13", "short")).toBe("Sat, 13 Feb");
  });
});
