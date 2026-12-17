import { Subscription } from "../models/Subscription";
import { Op } from "sequelize";

export class SubscriptionService {
  async getActiveSubscription(userId: number) {
    return Subscription.findOne({
      where: {
        user_id: userId,
        status: { [Op.in]: ["ACTIVE", "TRIALING"] },
        end_date: { [Op.gt]: new Date() }
      }
    });
  }
}
