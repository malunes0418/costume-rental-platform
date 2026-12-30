export type PayMongoSettlement = "PAID" | "EXPIRED" | "PENDING";

export const PAYMONGO_PAYMENT_METHOD_TYPES = ["card", "gcash", "paymaya", "grab_pay", "qrph"] as const;

export const PRO_VENDOR_PLAN = {
  code: "PRO",
  label: "Pro Vendor",
  amountPesos: 29,
  periodDays: 30
} as const;

export const MEMBERSHIP_PERIOD_MS = PRO_VENDOR_PLAN.periodDays * 24 * 60 * 60 * 1000;

export interface PayMongoPaymentRecord {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface PayMongoRefundRecord {
  id: string;
  amount: number;
  status: string;
  reference: string;
}

export interface PayMongoCheckoutRecord {
  id: string;
  status: string;
  referenceNumber: string;
  checkoutUrl: string;
  payments: PayMongoPaymentRecord[];
}

export function money(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function pesosToCentavos(pesos: number): number {
  return Math.round(money(pesos) * 100);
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

export function lineItemCentavos(pesos: number[]): number[] {
  const amounts = lineAmounts(pesos);
  const centavos = amounts.map((value) => pesosToCentavos(value));
  const target = pesosToCentavos(amounts.reduce((sum, value) => sum + value, 0));
  const drift = target - centavos.reduce((sum, value) => sum + value, 0);
  if (centavos.length > 0 && drift !== 0) {
    centavos[centavos.length - 1] += drift;
  }
  return centavos;
}

export function paidPayment(record: PayMongoCheckoutRecord): PayMongoPaymentRecord | null {
  return (
    record.payments.find(
      (payment) => payment.status.toLowerCase() === "paid" && payment.currency.toUpperCase() === "PHP"
    ) || null
  );
}

/** A session is paid only when PayMongo lists a paid PHP payment. An active or unpaid session is not proof. */
export function settlementFromRecord(record: PayMongoCheckoutRecord): PayMongoSettlement {
  if (paidPayment(record)) return "PAID";
  if (record.status.toLowerCase() === "expired") return "EXPIRED";
  return "PENDING";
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

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** Reads which refund or payment a refund event is about. The event itself is never trusted for amounts. */
export function readWebhookRefund(payload: unknown): { refundId: string; paymentId: string } | null {
  const event = asRecord(asRecord(asRecord(payload).data).attributes);
  if (!String(event.type || "").startsWith("payment.refund")) return null;
  const resource = asRecord(event.data);
  const id = String(resource.id || "");
  return {
    refundId: id.startsWith("ref_") ? id : "",
    paymentId: id.startsWith("pay_") ? id : String(asRecord(resource.attributes).payment_id || "")
  };
}

export function readWebhookCheckout(payload: unknown): { sessionId: string; referenceNumber: string } {
  const root = asRecord(payload);
  const data = asRecord(root.data);
  const attributes = asRecord(data.attributes);
  const resource = asRecord(attributes.data).id ? asRecord(attributes.data) : asRecord(data.data).id ? asRecord(data.data) : data;
  const resourceAttributes = asRecord(resource.attributes);
  const sessionId = String(resource.id || "");
  const referenceNumber = String(
    resourceAttributes.reference_number || attributes.reference_number || root.reference_number || ""
  );
  return {
    sessionId: sessionId.startsWith("cs_") ? sessionId : "",
    referenceNumber
  };
}
