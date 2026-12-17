import { Request, Response } from "express";
import { SubscriptionService } from "../services/SubscriptionService";
import { ApiResponse } from "../helpers/ApiResponse";
import { HttpError } from "../services/paymongo/httpError";
import { createPayMongoSubscriptionService } from "../services/paymongo/createPayMongoServices";

const payMongoSubscriptionService = createPayMongoSubscriptionService();

function fail(res: Response, error: unknown) {
  if (error instanceof HttpError) {
    ApiResponse.fail(res, error.message, error.statusCode);
    return;
  }
  ApiResponse.failFromError(res, error);
}

export class SubscriptionController {
  private subscriptionService = new SubscriptionService();

  async getMySubscription(req: Request, res: Response) {
    try {
      const subscription = await this.subscriptionService.getActiveSubscription(req.user!.id);
      return ApiResponse.ok(res, subscription);
    } catch (error: unknown) {
      return ApiResponse.failFromError(res, error);
    }
  }

  async checkout(req: Request, res: Response) {
    try {
      const planName = String((req.body as { planName?: string })?.planName || "");
      if (!planName) {
        return ApiResponse.fail(res, "Plan name is required", 400);
      }
      const session = await payMongoSubscriptionService.createCheckout(req.user!.id, planName);
      return ApiResponse.ok(res, session);
    } catch (error: unknown) {
      return fail(res, error);
    }
  }

  async sync(req: Request, res: Response) {
    try {
      const reference = String((req.body as { reference?: string })?.reference || "");
      if (!reference) {
        return ApiResponse.fail(res, "Payment reference is required", 400);
      }
      const result = await payMongoSubscriptionService.syncByReference(req.user!.id, reference);
      return ApiResponse.ok(res, result);
    } catch (error: unknown) {
      return fail(res, error);
    }
  }
}
