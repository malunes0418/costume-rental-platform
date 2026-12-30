import { describe, expect, it } from "vitest";

import {
  chipDay,
  firstWearDay,
  manilaToday,
  monthGrid,
  nearDay,
  shiftMonth,
  snapTime,
  suggestedWearDay,
  tripFor,
  tripFromRange,
  wearDayFrom,
  wordyDay
} from "./wearDate";

describe("wear days", () => {
  it("uses the day in Manila, not the visitor's day", () => {
    expect(manilaToday(new Date("2026-12-30T16:30:00Z"))).toBe("2026-12-31");
    expect(manilaToday(new Date("2026-12-30T15:59:00Z"))).toBe("2026-12-30");
  });

  it("arrives the day before and goes back the day after, across months", () => {
    expect(tripFor("2027-01-01")).toEqual({
      arrives: "2026-12-31",
      wear: "2027-01-01",
      wearUntil: "2027-01-01",
      sendBack: "2027-01-02"
    });
    expect(tripFor("2027-01-01", 3).sendBack).toBe("2027-01-04");
  });

  it("suggests a Saturday that leaves time to pack", () => {
    expect(suggestedWearDay("2027-01-20")).toBe("2027-01-23");
    expect(suggestedWearDay("2027-01-21")).toBe("2027-01-30");
    expect(firstWearDay("2027-01-20")).toBe("2027-01-21");
  });

  it("ignores days in the address bar that can't be booked", () => {
    expect(wearDayFrom("2027-01-21", "2027-01-20")).toBe("2027-01-21");
    expect(wearDayFrom("2027-01-20", "2027-01-20")).toBe("2027-01-23");
    expect(wearDayFrom("2027-02-31", "2027-01-20")).toBe("2027-01-23");
    expect(wearDayFrom(null, "2027-01-20")).toBe("2027-01-23");
  });

  it("reads saved bookings of any length", () => {
    expect(tripFromRange("2027-01-22", "2027-01-24")?.wear).toBe("2027-01-23");
    expect(tripFromRange("2027-01-22", "2027-01-27")).toMatchObject({
      wear: "2027-01-23",
      wearUntil: "2027-01-26"
    });
    expect(tripFromRange("2027-01-22", "2027-01-22")?.wear).toBe("2027-01-22");
    expect(tripFromRange(null, "2027-01-22")).toBeNull();
  });

  it("writes days the way the site says them", () => {
    expect(wordyDay("2027-01-23")).toBe("Sat 23 January");
    expect(chipDay("2027-01-22")).toBe("Fri 22 Jan");
    expect(nearDay("2027-01-22", "2027-01-22")).toBe("Today");
    expect(nearDay("2027-01-23", "2027-01-22")).toBe("Tomorrow");
    expect(snapTime("2027-01-22T00:10:00Z", "2027-01-22")).toBe("today, 8:10 am");
    expect(snapTime("2027-01-21T16:05:00Z", "2027-01-23")).toBe("Fri 22 Jan, 12:05 am");
  });

  it("lays out a month under the right weekdays", () => {
    const grid = monthGrid({ year: 2027, month: 0 });
    expect(grid.slice(0, 6)).toEqual([null, null, null, null, null, "2027-01-01"]);
    expect(grid.at(-1)).toBe("2027-01-31");
    expect(shiftMonth({ year: 2027, month: 0 }, -1)).toEqual({ year: 2026, month: 11 });
  });
});
