import { Request, Response } from "express";
import { ApiResponse } from "../helpers/ApiResponse";
import { conversationService } from "../services/conversationServiceSingleton";

export class ConversationController {
  async open(req: Request, res: Response) {
    try {
      const result = await conversationService.open(req.user!.id, req.body);
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Request failed";
      const status = message.includes("not found") ? 403 : 400;
      ApiResponse.failFromError(res, e, status);
    }
  }

  async list(req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await conversationService.listInbox(req.user!.id));
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e);
    }
  }

  async get(req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await conversationService.getForUser(Number(req.params.id), req.user!.id));
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e, 403);
    }
  }

  async listMessages(req: Request, res: Response) {
    try {
      ApiResponse.ok(
        res,
        await conversationService.listMessages(Number(req.params.id), req.user!.id)
      );
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e, 403);
    }
  }

  async createMessage(req: Request, res: Response) {
    try {
      ApiResponse.ok(
        res,
        await conversationService.send(Number(req.params.id), req.user!.id, req.body)
      );
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "";
      ApiResponse.failFromError(res, e, message.includes("not found") ? 403 : 400);
    }
  }

  async markRead(req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await conversationService.markRead(Number(req.params.id), req.user!.id));
    } catch (e: unknown) {
      ApiResponse.failFromError(res, e, 403);
    }
  }
}
