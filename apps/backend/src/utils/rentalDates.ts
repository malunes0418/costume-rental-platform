const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
/** The Philippines has no daylight saving, so the offset is fixed. */
export const MANILA_OFFSET = "+08:00";

export function assertValidRentalRange(startDate: Date, endDate: Date) {
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("startDate and endDate must be valid dates");
  }

  if (endDate.getTime() < startDate.getTime()) {
    throw new Error("endDate must be on or after startDate");
  }
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Accepts `2027-01-23` or a longer ISO timestamp and returns the calendar day it names. */
export function parseIsoDate(value: unknown, label = "Date"): string {
  const day = typeof value === "string" ? value.slice(0, 10) : value;
  if (!isIsoDate(day)) {
    throw new Error(`${label} must be a valid date`);
  }
  return day;
}

export function addIsoDays(day: string, amount: number): string {
  return toIsoDate(new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MS));
}

export function eachIsoDay(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addIsoDays(day, 1)) {
    days.push(day);
  }
  return days;
}

/** The calendar day in Manila, whatever time zone the server runs in. */
export function manilaToday(now: Date = new Date()): string {
  return toIsoDate(new Date(now.getTime() + 8 * 60 * 60 * 1000));
}

/** A costume arrives the day before it is first worn and goes back the day after it is last worn. */
export function rentalWindowForWearDate(wearDate: string, lastWearDate: string = wearDate) {
  if (lastWearDate < wearDate) {
    throw new Error("The last day you wear it can't be before the first");
  }
  return { startDate: addIsoDays(wearDate, -1), endDate: addIsoDays(lastWearDate, 1) };
}

export function assertNotInPast(startDate: string, now: Date = new Date()) {
  if (startDate < manilaToday(now)) {
    throw new Error("Those dates have already passed. Pick a later day.");
  }
}
