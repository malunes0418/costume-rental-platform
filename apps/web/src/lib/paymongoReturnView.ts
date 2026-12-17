import type { PayMongoReturnView } from "@/components/payments/PayMongoReturnStage";

export type PayMongoReturnSyncStatus = "PAID" | "FAILED" | "PENDING" | "error";

export function settlePayMongoReturn(input: {
  result: string | null;
  status: PayMongoReturnSyncStatus;
  canRetry: boolean;
}): { view: PayMongoReturnView; retry: boolean } {
  if (input.status === "PAID") return { view: "paid", retry: false };
  if (input.status === "FAILED") {
    return { view: input.result === "cancel" ? "cancelled" : "failed", retry: false };
  }
  if (input.result === "cancel") return { view: "cancelled", retry: false };
  if (input.status === "PENDING" && input.canRetry) return { view: "confirming", retry: true };
  if (input.status === "error" && input.canRetry) return { view: "confirming", retry: true };
  if (input.result === "failure") return { view: "failed", retry: false };
  return { view: "pending", retry: false };
}
