/**
 * SnapCos is booked by one day: the day you wear it. The costume arrives the day before
 * and goes back the day after. Days are plain `YYYY-MM-DD` strings in Manila time, so a
 * visitor's own clock or time zone can never shift a booking.
 */
export type IsoDay = string;

export type Trip = { arrives: IsoDay; wear: IsoDay; sendBack: IsoDay };

const DAY_MS = 86_400_000;
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

function utc(day: IsoDay) {
  return new Date(`${day}T00:00:00Z`);
}

export function isIsoDay(value: unknown): value is IsoDay {
  if (typeof value !== "string" || !ISO_DAY.test(value)) return false;
  const parsed = utc(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Accepts a plain day or a timestamp and returns the calendar day it names. */
export function toIsoDay(value: string | null | undefined): IsoDay | null {
  const day = value?.slice(0, 10);
  return isIsoDay(day) ? day : null;
}

export function manilaToday(now: Date = new Date()): IsoDay {
  return new Date(now.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);
}

/** The Manila calendar day a timestamp falls on. */
export function manilaDayOf(iso: string): IsoDay {
  return manilaToday(new Date(iso));
}

export function addDays(day: IsoDay, amount: number): IsoDay {
  return new Date(utc(day).getTime() + amount * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: IsoDay, to: IsoDay): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS);
}

/** The costume has to arrive the day before, so tomorrow is the soonest anyone can wear one. */
export function firstWearDay(today: IsoDay = manilaToday()): IsoDay {
  return addDays(today, 1);
}

/** The Saturday to suggest first: the next one that leaves a shop at least two days to pack. */
export function suggestedWearDay(today: IsoDay = manilaToday()): IsoDay {
  const soonest = addDays(today, 3);
  return addDays(soonest, (6 - utc(soonest).getUTCDay() + 7) % 7);
}

/** Reads a day from the address bar and ignores anything that can no longer be booked. */
export function wearDayFrom(value: string | null | undefined, today: IsoDay = manilaToday()): IsoDay {
  return isIsoDay(value) && value >= firstWearDay(today) ? value : suggestedWearDay(today);
}

export function tripFor(wear: IsoDay, length = 1): Trip & { wearUntil: IsoDay } {
  return {
    arrives: addDays(wear, -1),
    wear,
    wearUntil: addDays(wear, length - 1),
    sendBack: addDays(wear, length)
  };
}

/** Works out the three days of a saved booking, including older ones that ran longer. */
export function tripFromRange(
  start: string | null | undefined,
  end: string | null | undefined
): (Trip & { wearUntil: IsoDay }) | null {
  const from = toIsoDay(start);
  const to = toIsoDay(end);
  if (!from || !to || to < from) return null;
  const nights = daysBetween(from, to);
  if (nights < 2) return { arrives: from, wear: to, wearUntil: to, sendBack: to };
  return { arrives: from, wear: addDays(from, 1), wearUntil: addDays(to, -1), sendBack: to };
}

/** "Sat 23" */
export function shortDay(day: IsoDay) {
  const date = utc(day);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}`;
}

/** "Sat 23 Jan" */
export function chipDay(day: IsoDay) {
  return `${shortDay(day)} ${MONTHS[utc(day).getUTCMonth()].slice(0, 3)}`;
}

/** "Sat 23 January" */
export function wordyDay(day: IsoDay) {
  return `${shortDay(day)} ${MONTHS[utc(day).getUTCMonth()]}`;
}

/** "Saturday 23 January" */
export function fullDay(day: IsoDay) {
  const date = utc(day);
  return `${LONG_WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** "Today", "Tomorrow", "Yesterday", or the plain day. */
export function nearDay(day: IsoDay, today: IsoDay = manilaToday()) {
  const gap = daysBetween(today, day);
  if (gap === 0) return "Today";
  if (gap === 1) return "Tomorrow";
  if (gap === -1) return "Yesterday";
  return chipDay(day);
}

/** "8:10 am, Fri 22 Jan", always in Manila time. */
export function snapTime(iso: string | null | undefined, today: IsoDay = manilaToday()) {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const local = new Date(parsed.getTime() + MANILA_OFFSET_MS);
  const hour = local.getUTCHours();
  const time = `${hour % 12 || 12}:${String(local.getUTCMinutes()).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
  const day = local.toISOString().slice(0, 10);
  return day === today ? `today, ${time}` : `${chipDay(day)}, ${time}`;
}

export type MonthKey = { year: number; month: number };

export function monthOf(day: IsoDay): MonthKey {
  const date = utc(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

export function shiftMonth({ year, month }: MonthKey, amount: number): MonthKey {
  const date = new Date(Date.UTC(year, month + amount, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

export function monthTitle({ year, month }: MonthKey) {
  return `${MONTHS[month]} ${year}`;
}

/** Days of a month, padded with nulls so the first lands under its weekday (Sunday first). */
export function monthGrid({ year, month }: MonthKey): Array<IsoDay | null> {
  const first = new Date(Date.UTC(year, month, 1));
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const start = first.toISOString().slice(0, 10);
  return [
    ...Array.from({ length: first.getUTCDay() }, () => null),
    ...Array.from({ length }, (_, index) => addDays(start, index))
  ];
}

export { WEEKDAYS };
