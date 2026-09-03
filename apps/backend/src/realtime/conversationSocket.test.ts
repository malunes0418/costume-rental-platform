import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConversationService } from "../services/ConversationService";

vi.mock("../config/env", () => ({
  env: { frontendBaseUrl: "http://localhost:3000" }
}));

vi.mock("../helpers/JwtHelper", () => ({
  JwtHelper: { verifyToken: vi.fn() }
}));

vi.mock("../models/User", () => ({
  User: { findByPk: vi.fn(), update: vi.fn() }
}));

const socketIo = vi.hoisted(() => {
  const emit = vi.fn();
  const to = vi.fn();
  to.mockImplementation(() => ({ emit }));
  const state: { onConnection?: (socket: unknown) => void } = {};
  const server = {
    use: vi.fn(),
    on: vi.fn((event: string, cb: (socket: unknown) => void) => {
      if (event === "connection") state.onConnection = cb;
    }),
    to,
    emit: vi.fn()
  };
  return { emit, to, server, state };
});

vi.mock("socket.io", () => ({
  Server: vi.fn(function MockServer() {
    return socketIo.server;
  })
}));

import { User } from "../models/User";
import { attachConversationSocket, parseSocketToken } from "./conversationSocket";
import { PresenceService } from "./PresenceService";

function fakeSocket(userId: number, id = "sock-a") {
  const handlers: Record<string, (payload?: unknown) => void> = {};
  return {
    id,
    data: { userId },
    join: vi.fn(),
    on: vi.fn((event: string, cb: (payload?: unknown) => void) => {
      handlers[event] = cb;
    }),
    handlers
  };
}

function fakeConversationService() {
  return {
    getForUser: vi.fn(),
    listCounterpartIds: vi.fn().mockResolvedValue([7]),
    onMessageCreated: null,
    onRead: null
  };
}

function fakePresenceService() {
  return {
    connect: vi.fn().mockReturnValue({ becameOnline: false, generation: 1 }),
    disconnect: vi.fn().mockReturnValue({ wentOffline: false, generation: 1 }),
    stillOnlineAt: vi.fn().mockReturnValue(true),
    stillOfflineAt: vi.fn().mockReturnValue(true),
    persistLastActiveAtIfCurrent: vi.fn().mockResolvedValue(null),
    isOnline: vi.fn().mockReturnValue(true)
  };
}

describe("parseSocketToken", () => {
  it("reads crp.token from a cookie header", () => {
    expect(parseSocketToken("crp.token=abc")).toBe("abc");
  });

  it("decodes percent-encoded cookie values", () => {
    expect(parseSocketToken("crp.token=a%3Ab")).toBe("a:b");
  });

  it("returns null when the cookie is missing", () => {
    expect(parseSocketToken(undefined)).toBeNull();
    expect(parseSocketToken("other=1")).toBeNull();
  });

  it("prefers authToken when provided", () => {
    expect(parseSocketToken("crp.token=abc", "xyz")).toBe("xyz");
    expect(parseSocketToken(undefined, "  bearer-token  ")).toBe("bearer-token");
  });
});

describe("attachConversationSocket emitters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    socketIo.to.mockImplementation(() => ({ emit: socketIo.emit }));
    socketIo.state.onConnection = undefined;
  });

  it("relays typing through io.to(user:id), not io.emit", async () => {
    const conversationService = fakeConversationService();
    conversationService.getForUser.mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });
    const presenceService = fakePresenceService();
    attachConversationSocket(
      {} as import("http").Server,
      conversationService as unknown as ConversationService,
      presenceService as unknown as PresenceService
    );

    const socket = fakeSocket(4);
    socketIo.state.onConnection?.(socket);

    socket.handlers["typing:start"]?.({ conversation_id: 11 });
    await Promise.resolve();
    await Promise.resolve();

    expect(socketIo.to).toHaveBeenCalledWith("user:7");
    expect(socketIo.emit).toHaveBeenCalledWith("typing", {
      conversation_id: 11,
      user_id: 4,
      typing: true
    });
    expect(socketIo.server.emit).not.toHaveBeenCalled();
  });

  it("emits presence through io.to(user:id), not io.emit", async () => {
    const conversationService = fakeConversationService();
    const presenceService = fakePresenceService();
    presenceService.connect.mockReturnValue({ becameOnline: true, generation: 3 });
    vi.mocked(User.findByPk).mockResolvedValue({ last_active_at: null } as never);

    attachConversationSocket(
      {} as import("http").Server,
      conversationService as unknown as ConversationService,
      presenceService as unknown as PresenceService
    );

    const socket = fakeSocket(4);
    socketIo.state.onConnection?.(socket);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(presenceService.isOnline).toHaveBeenCalledWith(4);
    expect(socketIo.to).toHaveBeenCalledWith("user:7");
    expect(socketIo.emit).toHaveBeenCalledWith("presence", {
      user_id: 4,
      is_online: true,
      last_active_at: null
    });
    expect(socketIo.server.emit).not.toHaveBeenCalled();
  });

  it("still emits online if a second tab connects during User.findByPk", async () => {
    let release!: (value: unknown) => void;
    vi.mocked(User.findByPk).mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }) as Promise<never>
    );

    const presenceService = new PresenceService();
    const conversationService = fakeConversationService();
    attachConversationSocket(
      {} as import("http").Server,
      conversationService as unknown as ConversationService,
      presenceService
    );

    const first = fakeSocket(4, "sock-a");
    socketIo.state.onConnection?.(first);
    expect(presenceService.isOnline(4)).toBe(true);

    const second = fakeSocket(4, "sock-b");
    socketIo.state.onConnection?.(second);
    expect(presenceService.isOnline(4)).toBe(true);
    expect(presenceService.generationOf(4)).toBeGreaterThan(1);

    release({ last_active_at: null });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(socketIo.to).toHaveBeenCalledWith("user:7");
    expect(socketIo.emit).toHaveBeenCalledWith("presence", {
      user_id: 4,
      is_online: true,
      last_active_at: null
    });
    expect(socketIo.server.emit).not.toHaveBeenCalled();
  });
});
