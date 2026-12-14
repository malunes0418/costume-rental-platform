import { Router } from "express";
import { PaymentController } from "../controllers/PaymentController";
import { MayaPaymentController } from "../controllers/MayaPaymentController";
import { authMiddleware } from "../middleware/authMiddleware";
import { upload, setUploadKind } from "../middleware/uploadMiddleware";
import { uploadRateLimiter } from "../middleware/rateLimitMiddleware";

const router = Router();
const controller = new PaymentController();
const mayaController = new MayaPaymentController();

router.post("/maya/checkout", authMiddleware, (req, res) => mayaController.createCheckout(req, res));
router.post("/maya/sync", authMiddleware, (req, res) => mayaController.sync(req, res));

router.post(
  "/proof",
  authMiddleware,
  uploadRateLimiter,
  setUploadKind("proof"),
  upload.single("proof"),
  (req, res) => controller.uploadProof(req, res)
);
router.get("/my", authMiddleware, (req, res) => controller.myPayments(req, res));
router.get("/:id/proof", authMiddleware, (req, res) => controller.proof(req, res));

export default router;
