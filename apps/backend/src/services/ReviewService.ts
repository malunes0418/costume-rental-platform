import type { Request } from "express";
import type { CreateOrUpdateReviewRequest } from "../dto";
import { Review } from "../models/Review";
import { Reservation } from "../models/Reservation";
import { ReservationItem } from "../models/ReservationItem";
import { User } from "../models/User";

export class ReviewService {
  async createOrUpdateReview(userId: number, body: CreateOrUpdateReviewRequest) {
    const { costumeId, rating, comment } = body;
    const costumeIdNum = Number(costumeId);
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      throw new Error("Rating must be a whole number from 1 to 5");
    }
    await this.assertRented(userId, costumeIdNum);

    let review = await Review.findOne({ where: { user_id: userId, costume_id: costumeIdNum } });
    if (!review) {
      review = await Review.create({ user_id: userId, costume_id: costumeIdNum, rating: ratingNum, comment });
    } else {
      review.rating = ratingNum;
      review.comment = comment || "";
      await review.save();
    }
    return review;
  }

  private async assertRented(userId: number, costumeId: number) {
    const rental = await Reservation.findOne({
      attributes: ["id"],
      where: { user_id: userId, status: "COMPLETED" },
      include: [{ model: ReservationItem, as: "items", attributes: ["id"], where: { costume_id: costumeId }, required: true }]
    });
    if (!rental) {
      throw new Error("You can review a costume once your rental is finished");
    }
  }

  async listMine(userId: number) {
    return Review.findAll({ where: { user_id: userId }, order: [["updated_at", "DESC"]] });
  }

  async listCostumeReviews(params: Request["params"]) {
    return Review.findAll({
      where: { costume_id: Number(params.costumeId) },
      include: [{ model: User, attributes: ["id", "name", "avatar_url"] }],
      order: [["created_at", "DESC"]]
    });
  }

  async deleteReview(userId: number, params: Request["params"]) {
    const review = await Review.findOne({ where: { id: Number(params.id), user_id: userId } });
    if (!review) {
      throw new Error("Review not found");
    }
    await review.destroy();
  }
}
