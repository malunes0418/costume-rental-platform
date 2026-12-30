/** A rental is three days: it arrives the day before, you wear it, it goes back the day after. */
export const RENTAL_DAYS = 3;

export type RentalWindow = { startDate: string; endDate: string };

/** Returns the day unchanged when it is a real calendar day written YYYY-MM-DD, else undefined. */
export function parseWearDate(value: string | null | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function rentalWindow(wear: string): RentalWindow {
  return { startDate: addDays(wear, -1), endDate: addDays(wear, 1) };
}

/** Calendar day in the visitor's own time zone. */
export function toIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIsoDay(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Tomorrow: the costume has to arrive the day before it is worn. */
export function earliestWearDate(today: Date): string {
  return addDays(toIsoDay(today), 1);
}

export function formatWearDate(iso: string, style: "long" | "short" = "long"): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(date);
  const width = style;
  return `${part({ weekday: width })}, ${date.getUTCDate()} ${part({ month: width })}`;
}
