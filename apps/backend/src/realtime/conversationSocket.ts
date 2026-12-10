import { Server } from "socket.io";
import { isAllowedBrowserOrigin } from "../middleware/csrfOriginMiddleware";
import { JwtHelper } from "../helpers/JwtHelper";
import { User } from "../models/User";
import type { ConversationService } from "../services/ConversationService";
import { emitPresenceToCounterparts } from "./presenceEmit";
import type { PresenceService } from "./PresenceService";
import { createSocketEmitters, userRoom } from "./socketEmitters";
import { relayTypingEvent, stopTypingOnDisconnect, TypingTimeouts } from "./typingRelay";

export function parseSocketToken(cookieHeader?: string, authToken?: string) {
  if (authToken && authToken.trim()) return authToken.trim();
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)crp\.token=([^;]+)/);
  if (!match) return null;
  return decodeURIComponent(match[1]);
}

function catchSocketError(label: string, work: Promise<unknown>): void {
  void work.catch((err) => {
    console.error(label, err);
  });
}

export function attachConversationSocket(
  httpServer: import("http").Server,
  conversationService: ConversationService,
  presenceService: PresenceService
) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || isAllowedBrowserOrigin(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed"));
      },
      credentials: true
    }
  });
  const typingTimeouts = new TypingTimeouts();
  const { emitToUser } = createSocketEmitters(io);

  const emitTyping = (otherUserId: number, payload: { conversation_id: number; user_id: number; typing: boolean }) => {
    emitToUser(otherUserId, "typing", payload);
  };

  const emitPresence = async (userId: number, isOnline: boolean, lastActiveAt: Date | string | null) => {
    await emitPresenceToCounterparts({
      userId,
      isOnline,
      lastActiveAt,
      listCounterpartIds: (id) => conversationService.listCounterpartIds(id),
      emitToUser: (counterpartId, payload) => {
        emitToUser(counterpartId, "presence", payload);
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
    socket.join(userRoom(userId));

    const { becameOnline } = presenceService.connect(userId, socket.id);
    if (becameOnline) {
      catchSocketError(
        "conversation socket: failed to emit online presence",
        User.findByPk(userId, { attributes: ["last_active_at"] }).then(async (user) => {
          if (!presenceService.isOnline(userId)) return;
          await emitPresence(userId, true, user?.last_active_at ?? null);
        })
      );
    }

    socket.on("typing:start", (payload: unknown) => {
      catchSocketError(
        "conversation socket: failed to relay typing:start",
        relayTypingEvent({
          payload,
          userId,
          typing: true,
          getForUser: (conversationId, uid) => conversationService.getForUser(conversationId, uid),
          emitTyping,
          timeouts: typingTimeouts
        })
      );
    });

    socket.on("typing:stop", (payload: unknown) => {
      catchSocketError(
        "conversation socket: failed to relay typing:stop",
        relayTypingEvent({
          payload,
          userId,
          typing: false,
          getForUser: (conversationId, uid) => conversationService.getForUser(conversationId, uid),
          emitTyping,
          timeouts: typingTimeouts
        })
      );
    });

    socket.on("disconnect", () => {
      stopTypingOnDisconnect(typingTimeouts, userId, emitTyping);
      const { wentOffline, generation: offlineGeneration } = presenceService.disconnect(userId, socket.id);
      if (!wentOffline) return;
      catchSocketError(
        "conversation socket: failed to persist/emit offline presence",
        (async () => {
          const lastActiveAt = await presenceService.persistLastActiveAtIfCurrent(
            userId,
            offlineGeneration
          );
          if (lastActiveAt == null) return;
          if (!presenceService.stillOfflineAt(userId, offlineGeneration)) return;
          await emitPresence(userId, false, lastActiveAt);
        })()
      );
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
    io.to(userRoom(renterUserId)).to(userRoom(vendorUserId)).emit("message:new", payload);
    emitToUser(recipientUserId, "unread", { conversation_id: conversationId });
  };

  conversationService.onRead = ({ conversationId, userId, unread_count }) => {
    emitToUser(userId, "unread", { conversation_id: conversationId, unread_count });
  };

  return io;
}
