import { Router } from "express";
import { ConversationController } from "../controllers/ConversationController";

const router = Router();
const controller = new ConversationController();

router.post("/", (req, res) => controller.open(req, res));
router.get("/", (req, res) => controller.list(req, res));
router.get("/:id/messages", (req, res) => controller.listMessages(req, res));
router.post("/:id/messages", (req, res) => controller.createMessage(req, res));
router.post("/:id/read", (req, res) => controller.markRead(req, res));
router.get("/:id", (req, res) => controller.get(req, res));

export default router;
