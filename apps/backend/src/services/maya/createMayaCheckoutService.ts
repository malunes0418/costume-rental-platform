import { NotificationService } from "../NotificationService";
import { PaymentService } from "../PaymentService";
import { MayaClient } from "./MayaClient";
import { MayaCheckoutService } from "./MayaCheckoutService";
import { readMayaConfig } from "./mayaConfig";

export function createMayaCheckoutService() {
  const config = readMayaConfig();
  const notificationService = new NotificationService();
  return new MayaCheckoutService(
    new MayaClient(config),
    new PaymentService(notificationService),
    notificationService,
    config
  );
}
