import { Request, Response } from "express";
import { ApiResponse } from "../dto";
import { uploadPublicPath } from "../middleware/uploadMiddleware";
import { adminAuditService } from "../services/AdminAuditService";
import { refundService } from "../services/refunds/refundServiceSingleton";
import { resolveUploadAbsolutePath } from "../utils/fileStorage";

export class RefundController {
  private async answer(res: Response, work: () => Promise<unknown>) {
    try {
      ApiResponse.ok(res, await work());
    } catch (error: unknown) {
      ApiResponse.failFromError(res, error);
    }
  }

  markSent(req: Request, res: Response) {
    return this.answer(res, async () => {
      if (!req.file) throw new Error("Add a photo or screenshot that shows you sent it");
      return refundService.markSentByShop(
        req.user!.id,
        Number(req.params.id),
        uploadPublicPath(req.file),
        req.body?.note
      );
    });
  }

  confirmArrived(req: Request, res: Response) {
    return this.answer(res, () => refundService.confirmArrived(req.user!.id, Number(req.params.id)));
  }

  reportMissing(req: Request, res: Response) {
    return this.answer(res, () => refundService.reportMissing(req.user!.id, Number(req.params.id)));
  }

  async proof(req: Request, res: Response) {
    try {
      res.sendFile(resolveUploadAbsolutePath(await refundService.getProofForViewer(req.user!, Number(req.params.id))));
    } catch (error: unknown) {
      ApiResponse.failFromError(res, error, 404);
    }
  }

  listForTeam(req: Request, res: Response) {
    return this.answer(res, () => refundService.listForTeam(req.query.view === "all" ? "all" : "attention"));
  }

  retry(req: Request, res: Response) {
    return this.answer(res, async () => {
      const refund = await refundService.retryByTeam(Number(req.params.id));
      await adminAuditService.record({
        actorId: req.user!.id,
        action: "refund.retry",
        entityType: "refund",
        entityId: refund.id,
        after: { status: refund.status }
      });
      return refund;
    });
  }

  settle(req: Request, res: Response) {
    return this.answer(res, async () => {
      const note = String(req.body?.note ?? "");
      const refund = await refundService.settleByTeam(req.user!.id, Number(req.params.id), note);
      await adminAuditService.record({
        actorId: req.user!.id,
        action: "refund.settle",
        entityType: "refund",
        entityId: refund.id,
        after: { status: refund.status, amount: refund.amount },
        reason: note
      });
      return refund;
    });
  }
}
