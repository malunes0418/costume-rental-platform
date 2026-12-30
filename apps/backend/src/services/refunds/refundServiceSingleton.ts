import { NotificationService } from "../NotificationService";
import { PayMongoClient } from "../paymongo/PayMongoClient";
import { readPayMongoConfig } from "../paymongo/payMongoConfig";
import { RefundService } from "./RefundService";

export const refundService = new RefundService(new PayMongoClient(readPayMongoConfig()), new NotificationService());
