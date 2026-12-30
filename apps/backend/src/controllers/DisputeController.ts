import { Request, Response } from "express";
import { ApiResponse } from "../dto";
import { bookingDisputeService } from "../services/disputes/bookingDisputeSingleton";

/** Disputes as the renter and the shop on a booking see them. */
export class DisputeController {
  private async answer(res: Response, work: () => Promise<unknown>) {
    try {
      ApiResponse.ok(res, await work());
    } catch (error: unknown) {
      ApiResponse.failFromError(res, error);
    }
  }

  list(req: Request, res: Response) {
    return this.answer(res, () => bookingDisputeService.listForReservation(req.user!, Number(req.params.id)));
  }

  open(req: Request, res: Response) {
    return this.answer(res, () => bookingDisputeService.open(req.user!.id, Number(req.params.id), req.body?.message));
  }

  reply(req: Request, res: Response) {
    return this.answer(res, () =>
      bookingDisputeService.reply(req.user!, Number(req.params.disputeId), req.body?.message)
    );
  }
}
