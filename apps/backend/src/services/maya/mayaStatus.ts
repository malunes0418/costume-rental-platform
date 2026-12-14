export type MayaSettlement = "PAID" | "FAILED" | "EXPIRED" | "CANCELLED" | "PENDING";

export interface MayaMoneyRecord {
  totalAmount?: { value?: unknown; amount?: unknown; currency?: string };
  amount?: unknown;
  currency?: string;
  paymentStatus?: string | null;
  status?: string | null;
  requestReferenceNumber?: string | null;
  receiptNumber?: string | null;
  paymentDetails?: { paymentAt?: string | null } | null;
}

export function money(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function moneyEquals(left: number, right: number): boolean {
  return Math.abs(Number(left) - Number(right)) < 0.01;
}

export function lineAmounts(totals: number[]): number[] {
  const rounded = totals.map((value) => money(Number(value)));
  const target = money(totals.reduce((sum, value) => sum + Number(value), 0));
  const drift = money(target - rounded.reduce((sum, value) => sum + value, 0));
  if (rounded.length > 0 && drift !== 0) {
    rounded[rounded.length - 1] = money(rounded[rounded.length - 1] + drift);
  }
  return rounded;
}

function finiteAmount(raw: unknown): number {
  if (typeof raw !== "number" && typeof raw !== "string") return Number.NaN;
  const amount = Number(raw);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

export function readMayaMoney(record: MayaMoneyRecord): { amount: number; currency: string } {
  // Maya's checkout retrieve returns totalAmount.amount. Older samples use totalAmount.value.
  const fromValue = finiteAmount(record.totalAmount?.value);
  const fromTotalAmount = finiteAmount(record.totalAmount?.amount);
  const amount = Number.isFinite(fromValue)
    ? fromValue
    : Number.isFinite(fromTotalAmount)
      ? fromTotalAmount
      : finiteAmount(record.amount);
  const currency = (record.totalAmount?.currency || record.currency || "PHP").toUpperCase();
  return { amount, currency };
}

function mapOne(value: string): MayaSettlement | "UNKNOWN" {
  if (value === "PAYMENT_SUCCESS" || value === "CHECKOUT_SUCCESS") return "PAID";
  if (
    value === "PAYMENT_FAILED" ||
    value === "CHECKOUT_FAILURE" ||
    value === "CHECKOUT_FAILED" ||
    value === "FAILED"
  ) {
    return "FAILED";
  }
  if (value === "PAYMENT_EXPIRED" || value === "CHECKOUT_DROPOUT" || value === "EXPIRED") return "EXPIRED";
  if (
    value === "PAYMENT_CANCELLED" ||
    value === "PAYMENT_CANCELED" ||
    value === "CHECKOUT_CANCELLED" ||
    value === "CHECKOUT_CANCELED" ||
    value === "CANCELLED" ||
    value === "CANCELED"
  ) {
    return "CANCELLED";
  }
  if (
    value === "PENDING" ||
    value === "PENDING_TOKEN" ||
    value === "PENDING_PAYMENT" ||
    value === "FOR_AUTHENTICATION" ||
    value === "AUTHENTICATING" ||
    value === "PAYMENT_PROCESSING"
  ) {
    return "PENDING";
  }
  return "UNKNOWN";
}

/** Prefer Maya's paymentStatus. A bare checkout status of COMPLETED is not proof of payment. */
export function settlementFromRecord(record: MayaMoneyRecord): MayaSettlement {
  const candidates = [record.paymentStatus, record.status]
    .map((value) => String(value || "").toUpperCase())
    .filter(Boolean);

  for (const value of candidates) {
    const settlement = mapOne(value);
    if (settlement !== "UNKNOWN") return settlement;
  }

  // A paid checkout includes a receipt even when paymentStatus is omitted.
  // A bare COMPLETED status, with no receipt, is not proof of payment.
  if (String(record.status || "").toUpperCase() === "COMPLETED" && mayaPaymentCaptured(record)) {
    return "PAID";
  }

  return "PENDING";
}

export function mayaPaymentCaptured(record: MayaMoneyRecord): boolean {
  if (record.receiptNumber) return true;
  return Boolean(record.paymentDetails?.paymentAt);
}

export function mayaReceiptNumber(record: MayaMoneyRecord): string {
  return record.receiptNumber ? String(record.receiptNumber) : "";
}

export function splitBuyerName(name: string | null | undefined): { firstName: string; lastName: string } {
  const trimmed = (name || "").trim().replace(/\s+/g, " ");
  if (!trimmed) return { firstName: "SnapCos", lastName: "Customer" };
  const parts = trimmed.split(" ");
  if (parts.length === 1) return { firstName: clip(parts[0], 50), lastName: "Customer" };
  return { firstName: clip(parts[0], 50), lastName: clip(parts.slice(1).join(" "), 50) };
}

function clip(value: string, max: number) {
  return value.length <= max ? value : value.slice(0, max);
}

export function sameIdSet(left: Array<number | string>, right: Array<number | string>): boolean {
  const a = [...new Set(left.map((value) => Number(value)))].sort((x, y) => x - y);
  const b = [...new Set(right.map((value) => Number(value)))].sort((x, y) => x - y);
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function idsOverlap(left: Array<number | string>, right: Array<number | string>): boolean {
  const rightIds = new Set(right.map((value) => Number(value)));
  return left.some((value) => rightIds.has(Number(value)));
}
