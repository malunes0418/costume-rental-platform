import { Request, Response } from "express";
import { ApiResponse, CreateMayaCheckoutRequest, SyncMayaCheckoutRequest } from "../dto";
import { HttpError } from "../services/maya/httpError";
import { createMayaCheckoutService } from "../services/maya/createMayaCheckoutService";

const mayaCheckoutService = createMayaCheckoutService();

function fail(res: Response, error: unknown) {
  if (error instanceof HttpError) {
    ApiResponse.fail(res, error.message, error.statusCode);
    return;
  }
  ApiResponse.failFromError(res, error);
}

export class MayaPaymentController {
  async createCheckout(req: Request, res: Response) {
    try {
      const result = await mayaCheckoutService.createCheckout(req.user!.id, req.body as CreateMayaCheckoutRequest);
      ApiResponse.ok(res, result);
    } catch (error: unknown) {
      fail(res, error);
    }
  }

  async sync(req: Request, res: Response) {
    try {
      const reference = String((req.body as SyncMayaCheckoutRequest)?.reference || "");
      if (!reference) {
        ApiResponse.fail(res, "Payment reference is required", 400);
        return;
      }
      const result = await mayaCheckoutService.syncByReference(req.user!.id, reference);
      ApiResponse.ok(res, result);
    } catch (error: unknown) {
      fail(res, error);
    }
  }
}
