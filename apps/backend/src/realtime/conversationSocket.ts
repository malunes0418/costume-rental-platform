import { Server } from "socket.io";
import { env } from "../config/env";
import { JwtHelper } from "../helpers/JwtHelper";
import type { ConversationService } from "../services/ConversationService";

export function parseSocketToken(cookieHeader?: string, authToken?: string) {
  if (authToken && authToken.trim()) return authToken.trim();
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)crp\.token=([^;]+)/);
  if (!match) return null;
  return decodeURIComponent(match[1]);
}

export function attachConversationSocket(
  httpServer: import("http").Server,
  conversationService: ConversationService
) {
  const io = new Server(httpServer, {
    cors: { origin: env.frontendBaseUrl, credentials: true }
  });

  io.use((socket, next) => {
    try {
      const token = parseSocketToken(
        socket.handshake.headers.cookie,
        typeof socket.handshake.auth?.token === "string" ? socket.handshake.auth.token : undefined
      );
      if (!token) return next(new Error("Unauthorized"));
      const payload = JwtHelper.verifyToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${Number(socket.data.userId)}`);
  });

  conversationService.onMessageCreated = ({
    conversationId,
    renterUserId,
    vendorUserId,
    message,
    recipientUserId
  }) => {
    const payload = { conversation_id: conversationId, message };
    io.to(`user:${renterUserId}`).to(`user:${vendorUserId}`).emit("message:new", payload);
    io.to(`user:${recipientUserId}`).emit("unread", { conversation_id: conversationId });
  };

  conversationService.onRead = ({ conversationId, userId, unread_count }) => {
    io.to(`user:${userId}`).emit("unread", { conversation_id: conversationId, unread_count });
  };

  return io;
}
