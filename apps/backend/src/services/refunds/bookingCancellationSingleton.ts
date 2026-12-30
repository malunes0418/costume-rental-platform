import { NotificationService } from "../NotificationService";
import { createPayMongoCheckoutService } from "../paymongo/createPayMongoServices";
import { BookingCancellationService } from "./BookingCancellationService";
import { refundService } from "./refundServiceSingleton";

export const bookingCancellationService = new BookingCancellationService(
  refundService,
  createPayMongoCheckoutService(),
  new NotificationService()
);
