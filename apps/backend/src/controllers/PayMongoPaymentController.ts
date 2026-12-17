import { Request, Response } from "express";
import { ApiResponse, CreatePayMongoCheckoutRequest, SyncPayMongoCheckoutRequest } from "../dto";
import { HttpError } from "../services/paymongo/httpError";
import { createPayMongoCheckoutService } from "../services/paymongo/createPayMongoServices";

const payMongoCheckoutService = createPayMongoCheckoutService();

function fail(res: Response, error: unknown) {
  if (error instanceof HttpError) {
    ApiResponse.fail(res, error.message, error.statusCode);
    return;
  }
  ApiResponse.failFromError(res, error);
}

export class PayMongoPaymentController {
  async createCheckout(req: Request, res: Response) {
    try {
      const result = await payMongoCheckoutService.createCheckout(req.user!.id, req.body as CreatePayMongoCheckoutRequest);
      ApiResponse.ok(res, result);
    } catch (error: unknown) {
      fail(res, error);
    }
  }

  async sync(req: Request, res: Response) {
    try {
      const reference = String((req.body as SyncPayMongoCheckoutRequest)?.reference || "");
      if (!reference) {
        ApiResponse.fail(res, "Payment reference is required", 400);
        return;
      }
      const result = await payMongoCheckoutService.syncByReference(req.user!.id, reference);
      ApiResponse.ok(res, result);
    } catch (error: unknown) {
      fail(res, error);
    }
  }
}
