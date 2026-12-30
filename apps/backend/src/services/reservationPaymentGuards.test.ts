import { beforeEach, describe, expect, it, vi } from "vitest";
import { Payment } from "../models/Payment";
import { assertInitialPaymentApprovedForVendorReview } from "./reservationPaymentGuards";

vi.mock("../models/Payment", () => ({
  Payment: {
    findAll: vi.fn()
  }
}));

describe("reservationPaymentGuards", () => {
  beforeEach(() => {
    vi.mocked(Payment.findAll).mockReset();
  });

  it("requires an approved initial payment before vendor review", async () => {
    vi.mocked(Payment.findAll).mockResolvedValue([
      { reservation_ids: [9], status: "APPROVED", payment_purpose: "INITIAL_RESERVATION" }
    ] as never);

    await expect(
      assertInitialPaymentApprovedForVendorReview({ id: 9, user_id: 1 } as never)
    ).resolves.toBeUndefined();
  });
});
