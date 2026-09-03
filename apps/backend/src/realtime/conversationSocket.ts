import { Server } from "socket.io";
import { env } from "../config/env";
import { JwtHelper } from "../helpers/JwtHelper";
import { User } from "../models/User";
import type { ConversationService } from "../services/ConversationService";
import { emitPresenceToCounterparts } from "./presenceEmit";
import type { PresenceService } from "./PresenceService";
import { relayTypingEvent, TypingTimeouts } from "./typingRelay";

export function parseSocketToken(cookieHeader?: string, authToken?: string) {
  if (authToken && authToken.trim()) return authToken.trim();
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)crp\.token=([^;]+)/);
  if (!match) return null;
  return decodeURIComponent(match[1]);
}

export function attachConversationSocket(
  httpServer: import("http").Server,
  conversationService: ConversationService,
  presenceService: PresenceService
) {
  const io = new Server(httpServer, {
    cors: { origin: env.frontendBaseUrl, credentials: true }
  });
  const typingTimeouts = new TypingTimeouts();

  const emitTyping = (otherUserId: number, payload: { conversation_id: number; user_id: number; typing: boolean }) => {
    io.to(`user:${otherUserId}`).emit("typing", payload);
  };

  const emitPresence = async (userId: number, isOnline: boolean, lastActiveAt: Date | string | null) => {
    await emitPresenceToCounterparts({
      userId,
      isOnline,
      lastActiveAt,
      listCounterpartIds: (id) => conversationService.listCounterpartIds(id),
      emitToUser: (counterpartId, payload) => {
        io.to(`user:${counterpartId}`).emit("presence", payload);
      }
    });
  };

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
    const userId = Number(socket.data.userId);
    socket.join(`user:${userId}`);

    const { becameOnline } = presenceService.connect(userId, socket.id);
    if (becameOnline) {
      void User.findByPk(userId, { attributes: ["last_active_at"] }).then((user) =>
        emitPresence(userId, true, user?.last_active_at ?? null)
      );
    }

    socket.on("typing:start", (payload: unknown) => {
      void relayTypingEvent({
        payload,
        userId,
        typing: true,
        getForUser: (conversationId, uid) => conversationService.getForUser(conversationId, uid),
        emitTyping,
        timeouts: typingTimeouts
      });
    });

    socket.on("typing:stop", (payload: unknown) => {
      void relayTypingEvent({
        payload,
        userId,
        typing: false,
        getForUser: (conversationId, uid) => conversationService.getForUser(conversationId, uid),
        emitTyping,
        timeouts: typingTimeouts
      });
    });

    socket.on("disconnect", () => {
      const { wentOffline } = presenceService.disconnect(userId, socket.id);
      if (wentOffline) {
        void emitPresence(userId, false, new Date());
      }
    });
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
