export function assertValidRentalRange(startDate: Date, endDate: Date) {
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("startDate and endDate must be valid dates");
  }

  if (endDate.getTime() < startDate.getTime()) {
    throw new Error("endDate must be on or after startDate");
  }
}

/** Returns the date unchanged when it is a real calendar day written YYYY-MM-DD, else null. */
export function parseIsoDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}
