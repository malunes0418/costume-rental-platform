import { Request, Response } from "express";
import { ApiResponse } from "../helpers/ApiResponse";
import { PublicProfileService } from "../services/PublicProfileService";

const publicProfileService = new PublicProfileService();

function failFromProfileError(res: Response, e: unknown) {
  const message = e instanceof Error ? e.message : "Request failed";
  const status = /not found/i.test(message) ? 404 : 400;
  ApiResponse.fail(res, message, status);
}

export class PublicProfileController {
  async getVendor(req: Request, res: Response) {
    try {
      const result = await publicProfileService.getVendor(Number(req.params.userId));
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      failFromProfileError(res, e);
    }
  }

  async getRenter(req: Request, res: Response) {
    try {
      const result = await publicProfileService.getRenter(req.user!.id, Number(req.params.userId));
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      failFromProfileError(res, e);
    }
  }
}
