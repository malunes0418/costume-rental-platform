import { NotificationService } from "../NotificationService";
import { PayoutService } from "../PayoutService";
import { refundService } from "../refunds/refundServiceSingleton";
import { BookingDisputeService } from "./BookingDisputeService";

export const bookingDisputeService = new BookingDisputeService(
  refundService,
  new NotificationService(),
  new PayoutService()
);
