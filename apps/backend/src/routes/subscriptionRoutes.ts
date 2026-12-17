import { Router } from "express";
import { SubscriptionController } from "../controllers/SubscriptionController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();
const controller = new SubscriptionController();

router.get("/me", authMiddleware, (req, res) => controller.getMySubscription(req, res));
router.post("/checkout", authMiddleware, (req, res) => controller.checkout(req, res));
router.post("/sync", authMiddleware, (req, res) => controller.sync(req, res));

export default router;
