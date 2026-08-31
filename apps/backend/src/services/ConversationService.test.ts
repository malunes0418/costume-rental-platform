import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../models/Conversation", () => ({
  Conversation: { findOrCreate: vi.fn(), findByPk: vi.fn(), findAll: vi.fn() }
}));
vi.mock("../models/ConversationRead", () => ({
  ConversationRead: { findOne: vi.fn(), upsert: vi.fn() }
}));
vi.mock("../models/Message", () => ({
  Message: { create: vi.fn(), findAll: vi.fn(), findOne: vi.fn() }
}));
vi.mock("../models/User", () => ({
  User: { findByPk: vi.fn() }
}));
vi.mock("../models/Costume", () => ({
  Costume: { findByPk: vi.fn() }
}));
vi.mock("../models/Reservation", () => ({
  Reservation: { findByPk: vi.fn() }
}));

import { Conversation } from "../models/Conversation";
import { ConversationRead } from "../models/ConversationRead";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { Costume } from "../models/Costume";
import { ConversationService } from "./ConversationService";

describe("ConversationService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("opens a renter-vendor conversation", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({ id: 7 } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 1, renter_user_id: 4, vendor_user_id: 7 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7 }
      })
    );
    expect(result.conversation.id).toBe(1);
    expect(result.costume_id).toBe(3);
  });

  it("rejects messaging yourself", async () => {
    const service = new ConversationService();
    await expect(service.open(9, { as: "renter", vendor_user_id: 9 })).rejects.toThrow(/yourself/);
  });

  it("hides conversations from non-participants", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7
    } as never);
    const service = new ConversationService();
    await expect(service.getForUser(1, 99)).rejects.toThrow(/not found/);
  });

  it("sends without a bad costume tag", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7,
      save: vi.fn(),
      updated_at: new Date()
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({ id: 3, owner_id: 99 } as never);
    vi.mocked(Message.create).mockResolvedValue({
      id: 50,
      conversation_id: 1,
      sender_id: 4,
      content: "Hi",
      costume_id: null,
      reservation_id: null
    } as never);
    const service = new ConversationService();
    await service.send(1, 4, { content: "Hi", costume_id: 3 });
    expect(Message.create).toHaveBeenCalledWith(
      expect.objectContaining({ costume_id: null, content: "Hi" })
    );
  });

  it("stores last read message id", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7
    } as never);
    vi.mocked(Message.findOne).mockResolvedValue({ id: 50 } as never);
    vi.mocked(ConversationRead.upsert).mockResolvedValue({} as never);
    const service = new ConversationService();
    await service.markRead(1, 4);
    expect(ConversationRead.upsert).toHaveBeenCalledWith({
      conversation_id: 1,
      user_id: 4,
      last_read_message_id: 50
    });
  });
});
