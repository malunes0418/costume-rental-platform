import { Router } from "express";
import { RefundController } from "../controllers/RefundController";
import { authMiddleware } from "../middleware/authMiddleware";
import { uploadRateLimiter } from "../middleware/rateLimitMiddleware";
import { setUploadKind, upload } from "../middleware/uploadMiddleware";

const router = Router();
const controller = new RefundController();

router.use(authMiddleware);
router.post("/:id/sent", uploadRateLimiter, setUploadKind("proof"), upload.single("proof"), (req, res) =>
  controller.markSent(req, res)
);
router.post("/:id/arrived", (req, res) => controller.confirmArrived(req, res));
router.post("/:id/missing", (req, res) => controller.reportMissing(req, res));
router.get("/:id/proof", (req, res) => controller.proof(req, res));

export default router;
