import { refundService } from "./refundServiceSingleton";

const EVERY_MS = 15 * 60 * 1000;

/** PayMongo doesn't resend missed refund events, so open refunds are checked every 15 minutes too. */
export function startRefundTimer() {
  const check = () =>
    void refundService.checkOpenRefunds().catch((error) => console.error("[Refunds] Check failed:", error));
  check();
  setInterval(check, EVERY_MS).unref();
}
