import { Request, Response } from "express";
import { CostumeService } from "../services/CostumeService";
import { ReservationService } from "../services/ReservationService";
import {
  ApiResponse,
  CostumeAvailabilityResponse,
  CostumeBookedDaysResponse,
  CostumeDetailResponse,
  CostumeListResponse
} from "../dto";

const costumeService = new CostumeService();
const reservationService = new ReservationService();

export class CostumeController {
  async browseMeta(req: Request, res: Response) {
    try {
      const result = await costumeService.browseMetaFromRequestQuery(req.query);
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async list(req: Request, res: Response) {
    try {
      const result = await costumeService.listFromRequestQuery(req.query);
      ApiResponse.ok(res, result as CostumeListResponse);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async snap(req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await costumeService.snapFromRequestQuery(req.query));
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async bookedDays(req: Request, res: Response) {
    try {
      const result: CostumeBookedDaysResponse = await reservationService.bookedDaysForCostumeRoute(req.params, req.query);
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const result = await costumeService.getByIdFromParams(req.params);
      ApiResponse.ok(res, result as CostumeDetailResponse);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e, 404);
    }
  }

  async availability(req: Request, res: Response) {
    try {
      const result: CostumeAvailabilityResponse = await reservationService.availabilityForCostumeRoute(
        req.params,
        req.query
      );
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }
}
