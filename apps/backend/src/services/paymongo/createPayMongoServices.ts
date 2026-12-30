import { NotificationService } from "../NotificationService";
import { PaymentService } from "../PaymentService";
import { PayMongoCheckoutService } from "./PayMongoCheckoutService";
import { PayMongoClient } from "./PayMongoClient";
import { PayMongoSubscriptionService } from "./PayMongoSubscriptionService";
import { refundService } from "../refunds/refundServiceSingleton";
import { readPayMongoConfig } from "./payMongoConfig";

export function createPayMongoCheckoutService() {
  const config = readPayMongoConfig();
  const notificationService = new NotificationService();
  return new PayMongoCheckoutService(
    new PayMongoClient(config),
    new PaymentService(notificationService),
    notificationService,
    config,
    refundService
  );
}

export function createPayMongoSubscriptionService() {
  const config = readPayMongoConfig();
  return new PayMongoSubscriptionService(new PayMongoClient(config), config);
}
