import { Request, Response } from "express";
import { CostumeService } from "../services/CostumeService";
import { resolveStoredImage } from "../domain/costumeImageLinks";
import { ReservationService } from "../services/ReservationService";
import {
  ApiResponse,
  CostumeAvailabilityResponse,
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

  async lineUp(_req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await costumeService.lineUp());
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async image(req: Request, res: Response) {
    try {
      const variant = req.params.variant === "cutout" ? "cutout" : "photo";
      const source = await costumeService.imageSource(Number(req.params.imageId), variant);
      const resolved = source ? resolveStoredImage(source) : null;
      if (!resolved) {
        res.status(404).end();
        return;
      }
      res.setHeader("Cache-Control", "public, max-age=86400");
      if ("redirect" in resolved) {
        res.redirect(302, resolved.redirect);
        return;
      }
      res.type(resolved.type).send(resolved.body);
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
      const reservations = await reservationService.availabilityForCostumeRoute(req.params, req.query);
      ApiResponse.ok(res, reservations as CostumeAvailabilityResponse);
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }
}
