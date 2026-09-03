import { Request, Response } from "express";
import { ApiResponse } from "../helpers/ApiResponse";
import { conversationService } from "../services/conversationServiceSingleton";

function failFromConversationError(res: Response, e: unknown) {
  if (e instanceof Error && e.message === "Conversation not found") {
    ApiResponse.failFromError(res, e, 403);
    return;
  }
  ApiResponse.failFromError(res, e);
}

export class ConversationController {
  async open(req: Request, res: Response) {
    try {
      const result = await conversationService.open(req.user!.id, req.body);
      ApiResponse.ok(res, result);
    } catch (e: unknown) {
      failFromConversationError(res, e);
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
      ApiResponse.ok(
        res,
        await conversationService.getHeaderForUser(Number(req.params.id), req.user!.id)
      );
    } catch (e: unknown) {
      failFromConversationError(res, e);
    }
  }

  async listMessages(req: Request, res: Response) {
    try {
      ApiResponse.ok(
        res,
        await conversationService.listMessages(Number(req.params.id), req.user!.id)
      );
    } catch (e: unknown) {
      failFromConversationError(res, e);
    }
  }

  async createMessage(req: Request, res: Response) {
    try {
      ApiResponse.ok(
        res,
        await conversationService.send(Number(req.params.id), req.user!.id, req.body)
      );
    } catch (e: unknown) {
      failFromConversationError(res, e);
    }
  }

  async markRead(req: Request, res: Response) {
    try {
      ApiResponse.ok(res, await conversationService.markRead(Number(req.params.id), req.user!.id));
    } catch (e: unknown) {
      failFromConversationError(res, e);
    }
  }
}
