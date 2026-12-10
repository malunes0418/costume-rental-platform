/** One peso formatter for storefront, vendor, and admin surfaces. */
export function formatPeso(
  value: number | string | null | undefined,
  fractionDigits?: number
): string {
  const amount = typeof value === "number" ? value : Number(value);
  const safe = Number.isFinite(amount) ? amount : 0;
  const digits = fractionDigits ?? (Number.isInteger(safe) ? 0 : 2);
  return `₱${safe.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })}`;
}

export function asMoney(value: number | string | null | undefined): number {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : 0;
}
