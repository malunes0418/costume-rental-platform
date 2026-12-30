import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../models/Review", () => ({ Review: { findOne: vi.fn(), create: vi.fn() } }));
vi.mock("../models/Reservation", () => ({ Reservation: { findOne: vi.fn() } }));
vi.mock("../models/ReservationItem", () => ({ ReservationItem: {} }));
vi.mock("../models/User", () => ({ User: {} }));

import { Reservation } from "../models/Reservation";
import { Review } from "../models/Review";
import { ReviewService } from "./ReviewService";

const service = new ReviewService();

describe("ReviewService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("refuses a review from someone who never finished renting the costume", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(null as never);
    await expect(service.createOrUpdateReview(4, { costumeId: 10, rating: 5 })).rejects.toThrow("once your rental is finished");
    expect(Review.create).not.toHaveBeenCalled();
  });

  it("accepts a review after a finished rental", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue({ id: 55 } as never);
    vi.mocked(Review.findOne).mockResolvedValue(null as never);
    await service.createOrUpdateReview(4, { costumeId: 10, rating: 4, comment: "Roomy" });
    expect(Review.create).toHaveBeenCalledWith({ user_id: 4, costume_id: 10, rating: 4, comment: "Roomy" });
  });

  it.each([0, 6, 4.5, Number.NaN])("refuses a rating of %s", async (rating) => {
    await expect(service.createOrUpdateReview(4, { costumeId: 10, rating })).rejects.toThrow("1 to 5");
  });
});
