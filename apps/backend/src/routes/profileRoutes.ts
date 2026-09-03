import { Router } from "express";
import { PublicProfileController } from "../controllers/PublicProfileController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();
const controller = new PublicProfileController();

router.get("/vendors/:userId", (req, res) => controller.getVendor(req, res));
router.get("/users/:userId", authMiddleware, (req, res) => controller.getRenter(req, res));

export default router;
