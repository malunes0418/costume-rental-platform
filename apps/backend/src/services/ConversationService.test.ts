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
vi.mock("../models/CostumeImage", () => ({
  CostumeImage: {}
}));
vi.mock("../models/Reservation", () => ({
  Reservation: { findByPk: vi.fn() }
}));

vi.mock("../models/VendorProfile", () => ({ VendorProfile: {} }));

import { Conversation } from "../models/Conversation";
import { ConversationRead } from "../models/ConversationRead";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { Costume } from "../models/Costume";
import { Reservation } from "../models/Reservation";
import { ConversationService } from "./ConversationService";

describe("ConversationService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("opens a renter-vendor conversation", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 1, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 }
      })
    );
    expect(result.conversation.id).toBe(1);
    expect(result.conversation.costume_id).toBe(3);
    expect(result.costume_id).toBe(3);
  });

  it("rejects messaging yourself", async () => {
    const service = new ConversationService();
    await expect(
      service.open(9, { as: "renter", vendor_user_id: 9, costume_id: 3 })
    ).rejects.toThrow(/yourself/);
  });

  it("rejects vendor open without reservation_id", async () => {
    const service = new ConversationService();
    await expect(service.open(7, { as: "vendor", renter_user_id: 4 })).rejects.toThrow(
      "Conversation not found"
    );
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("rejects vendor open when the reservation is owned by someone else", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [{ Costume: { owner_id: 99 } }]
    } as never);
    const service = new ConversationService();
    await expect(
      service.open(7, { as: "vendor", renter_user_id: 4, reservation_id: 25 })
    ).rejects.toThrow("Conversation not found");
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("rejects messaging yourself when caller id is a string BIGINT", async () => {
    const service = new ConversationService();
    await expect(
      service.open("9" as unknown as number, { as: "renter", vendor_user_id: 9, costume_id: 3 })
    ).rejects.toThrow(/yourself/);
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

  it("allows a participant when conversation ids are MySQL strings", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: "1",
      renter_user_id: "4",
      vendor_user_id: "7"
    } as never);
    const service = new ConversationService();
    const conversation = await service.getForUser(1, 4);
    expect(conversation).toMatchObject({ renter_user_id: "4", vendor_user_id: "7" });
  });

  it("keeps a costume tag when owner_id is a string BIGINT", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: "4",
      vendor_user_id: "7",
      save: vi.fn(),
      updated_at: new Date()
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({ id: "3", owner_id: "7" } as never);
    vi.mocked(Message.create).mockResolvedValue({ id: 50 } as never);
    const service = new ConversationService();
    await service.send(1, 4, { content: "Hi", costume_id: 3 });
    expect(Message.create).toHaveBeenCalledWith(expect.objectContaining({ costume_id: 3 }));
  });

  it("keeps a reservation tag when item owner ids are string BIGINTs", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: "4",
      vendor_user_id: "7",
      save: vi.fn(),
      updated_at: new Date()
    } as never);
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: "4",
      items: [{ Costume: { owner_id: "7" } }]
    } as never);
    vi.mocked(Message.create).mockResolvedValue({ id: 50 } as never);
    const service = new ConversationService();
    await service.send(1, 4, { content: "Hi", reservation_id: 25 });
    expect(Message.create).toHaveBeenCalledWith(
      expect.objectContaining({ reservation_id: 25 })
    );
  });

  it("does not count own messages as unread when sender_id is a string", async () => {
    vi.mocked(Conversation.findAll).mockResolvedValue([
      { id: "1", renter_user_id: "4", vendor_user_id: "7", updated_at: new Date() }
    ] as never);
    vi.mocked(User.findByPk).mockResolvedValue({ id: "7", name: "Vendor" } as never);
    vi.mocked(Message.findAll).mockResolvedValue([
      { id: "10", sender_id: "4", content: "Hi", created_at: new Date() },
      { id: "11", sender_id: "7", content: "Hello", created_at: new Date() }
    ] as never);
    vi.mocked(ConversationRead.findOne).mockResolvedValue(null as never);
    const service = new ConversationService();
    const rows = await service.listInbox(4);
    expect(rows[0].unread_count).toBe(1);
    expect(rows[0].id).toBe(1);
    expect(rows[0].counterpart.id).toBe(7);
    expect(rows[0].last_message).toEqual(
      expect.objectContaining({ id: 11, sender_id: 7 })
    );
  });

  it("returns numeric ids from open, listMessages, and send", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: "1", renter_user_id: "4", vendor_user_id: "7", costume_id: "3" },
      true
    ] as never);
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: "1",
      renter_user_id: "4",
      vendor_user_id: "7",
      save: vi.fn(),
      updated_at: new Date()
    } as never);
    vi.mocked(Message.findAll).mockResolvedValue([
      {
        id: "10",
        conversation_id: "1",
        sender_id: "4",
        content: "Hi",
        costume_id: "3",
        reservation_id: null
      }
    ] as never);
    vi.mocked(Message.create).mockResolvedValue({
      id: "50",
      conversation_id: "1",
      sender_id: "4",
      content: "Hi",
      costume_id: "3",
      reservation_id: null
    } as never);

    const service = new ConversationService();
    const opened = await service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 });
    expect(opened.conversation.id).toBe(1);
    expect(opened.conversation.renter_user_id).toBe(4);
    expect(opened.conversation.vendor_user_id).toBe(7);
    expect(opened.conversation.costume_id).toBe(3);

    const messages = await service.listMessages(1, 4);
    expect(messages[0]).toEqual(
      expect.objectContaining({
        id: 10,
        conversation_id: 1,
        sender_id: 4,
        costume_id: 3,
        reservation_id: null
      })
    );

    const sent = await service.send(1, 4, { content: "Hi" });
    expect(sent).toEqual(
      expect.objectContaining({
        id: 50,
        conversation_id: 1,
        sender_id: 4,
        costume_id: 3,
        reservation_id: null
      })
    );
  });

  it("emits numeric ids on onMessageCreated", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: "1",
      renter_user_id: "4",
      vendor_user_id: "7",
      save: vi.fn(),
      updated_at: new Date()
    } as never);
    vi.mocked(Message.create).mockResolvedValue({
      id: "50",
      conversation_id: "1",
      sender_id: "4",
      content: "Hi",
      costume_id: null,
      reservation_id: null
    } as never);
    const service = new ConversationService();
    const onMessageCreated = vi.fn();
    service.onMessageCreated = onMessageCreated;
    await service.send(1, 4, { content: "Hi" });
    expect(onMessageCreated).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: 1,
        renterUserId: 4,
        vendorUserId: 7,
        recipientUserId: 7,
        message: expect.objectContaining({ id: 50, sender_id: 4 })
      })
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

  it("invokes onRead after markRead", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7
    } as never);
    vi.mocked(Message.findOne).mockResolvedValue({ id: 50 } as never);
    vi.mocked(ConversationRead.upsert).mockResolvedValue({} as never);
    const service = new ConversationService();
    const onRead = vi.fn();
    service.onRead = onRead;
    const result = await service.markRead(1, 4);
    expect(result).toEqual({ unread_count: 0 });
    expect(onRead).toHaveBeenCalledWith({
      conversationId: 1,
      userId: 4,
      unread_count: 0
    });
  });

  it("rejects renter open without costume_id", async () => {
    const service = new ConversationService();
    await expect(service.open(4, { as: "renter", vendor_user_id: 7 })).rejects.toThrow(
      /costume_id is required/
    );
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("rejects renter open when the costume is not owned by the vendor", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 99,
      status: "ACTIVE",
      is_active: true,
      CostumeImages: []
    } as never);
    const service = new ConversationService();
    await expect(
      service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 })
    ).rejects.toThrow();
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("findOrCreates a renter open on renter, vendor, and costume_id", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: "https://cdn/v.png",
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: [{ image_url: "/hero.jpg", is_primary: true }]
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 1, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
        defaults: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 }
      })
    );
    expect(result.conversation.costume_id).toBe(3);
    expect(result.costume).toEqual(
      expect.objectContaining({
        id: 3,
        name: "Elsa",
        primary_image: "/hero.jpg",
        detail_url: "/costumes/3"
      })
    );
    expect(result.counterpart).toEqual(
      expect.objectContaining({
        id: 7,
        name: "Vendor",
        avatar_url: "https://cdn/v.png",
        profile_type: "vendor",
        profile_url: "/vendors/7"
      })
    );
    expect(result.counterpart).not.toHaveProperty("email");
  });

  it("infers costume_id for vendor open when reservation_id is present without costume_id", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [{ costume_id: 3, Costume: { id: 3, owner_id: 7 } }]
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 4,
      name: "Renter",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 1, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(7, { as: "vendor", renter_user_id: 4, reservation_id: 25 });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 }
      })
    );
    expect(result.costume_id).toBe(3);
  });

  it("rejects vendor open when the costume is not on that reservation", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [{ costume_id: 3, Costume: { id: 3, owner_id: 7 } }]
    } as never);
    const service = new ConversationService();
    await expect(
      service.open(7, { as: "vendor", renter_user_id: 4, reservation_id: 25, costume_id: 99 })
    ).rejects.toThrow();
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("findOrCreates a vendor open on the renter-vendor-costume triple", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [{ costume_id: 3, Costume: { id: 3, owner_id: 7 } }]
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 4,
      name: "Renter",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 2, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(7, {
      as: "vendor",
      renter_user_id: 4,
      reservation_id: 25,
      costume_id: 3
    });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
        defaults: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 }
      })
    );
    expect(result.conversation.costume_id).toBe(3);
    expect(result.reservation_id).toBe(25);
    expect(result.counterpart.profile_type).toBe("renter");
    expect(result.counterpart.profile_url).toBe("/users/4");
  });

  it("never findOrCreates a General conversation with null costume_id", async () => {
    const service = new ConversationService();
    await expect(service.open(4, { as: "renter", vendor_user_id: 7 })).rejects.toThrow(
      /costume_id is required/
    );
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
    const calls = vi.mocked(Conversation.findOrCreate).mock.calls;
    for (const [args] of calls) {
      expect(args?.where).not.toEqual(expect.objectContaining({ costume_id: null }));
      expect(args?.defaults).not.toEqual(expect.objectContaining({ costume_id: null }));
    }
  });

  it("infers the first vendor-owned costume when a renter opens with reservation_id only", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [
        { Costume: { id: 11, owner_id: 99 } },
        { Costume: { id: 3, owner_id: 7 } },
        { Costume: { id: 9, owner_id: 7 } }
      ]
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 1, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(4, {
      as: "renter",
      vendor_user_id: 7,
      reservation_id: 25
    });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 3 }
      })
    );
    expect(result.costume_id).toBe(3);
    expect(result.reservation_id).toBe(25);
  });

  it("uses an explicit costume_id when provided with reservation_id", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [
        { Costume: { id: 3, owner_id: 7 } },
        { Costume: { id: 9, owner_id: 7 } }
      ]
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 9,
      name: "Thor",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 200,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 4, renter_user_id: 4, vendor_user_id: 7, costume_id: 9 },
      true
    ] as never);
    const service = new ConversationService();
    await service.open(4, {
      as: "renter",
      vendor_user_id: 7,
      reservation_id: 25,
      costume_id: 9
    });
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 9 }
      })
    );
  });

  it("rejects renter open of a DRAFT costume without a shared booking", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Secret Elsa",
      owner_id: 7,
      status: "DRAFT",
      is_active: true,
      CostumeImages: [{ image_url: "/secret.jpg", is_primary: true }]
    } as never);
    const service = new ConversationService();
    await expect(
      service.open(4, { as: "renter", vendor_user_id: 7, costume_id: 3 })
    ).rejects.toThrow(/Costume not found/);
    expect(Conversation.findOrCreate).not.toHaveBeenCalled();
  });

  it("allows vendor open of a HIDDEN costume that is on the shared reservation", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [{ costume_id: 3, Costume: { id: 3, owner_id: 7 } }]
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 4,
      name: "Renter",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "HIDDEN",
      is_active: false,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 2, renter_user_id: 4, vendor_user_id: 7, costume_id: 3 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(7, {
      as: "vendor",
      renter_user_id: 4,
      reservation_id: 25,
      costume_id: 3
    });
    expect(Conversation.findOrCreate).toHaveBeenCalled();
    expect(result.costume_id).toBe(3);
    expect(result.costume?.price_or_status).toBe("Unavailable");
  });

  it("infers a backfilled costume_id when a reservation has several vendor-owned items", async () => {
    vi.mocked(Reservation.findByPk).mockResolvedValue({
      id: 25,
      user_id: 4,
      items: [
        { Costume: { id: 3, owner_id: 7 } },
        { Costume: { id: 9, owner_id: 7 } }
      ]
    } as never);
    vi.mocked(Conversation.findAll).mockResolvedValue([
      { costume_id: 9, updated_at: new Date("2026-09-01") },
      { costume_id: 3, updated_at: new Date("2026-01-01") }
    ] as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 9,
      name: "Thor",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 200,
      CostumeImages: []
    } as never);
    vi.mocked(Conversation.findOrCreate).mockResolvedValue([
      { id: 8, renter_user_id: 4, vendor_user_id: 7, costume_id: 9 },
      true
    ] as never);
    const service = new ConversationService();
    const result = await service.open(4, {
      as: "renter",
      vendor_user_id: 7,
      reservation_id: 25
    });
    expect(result.costume_id).toBe(9);
    expect(Conversation.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { renter_user_id: 4, vendor_user_id: 7, costume_id: 9 }
      })
    );
  });

  it("lists inbox counterpart avatar and a costume summary when costume_id is set", async () => {
    vi.mocked(Conversation.findAll).mockResolvedValue([
      {
        id: 1,
        renter_user_id: 4,
        vendor_user_id: 7,
        costume_id: 3,
        updated_at: new Date(),
        vendor: {
          id: 7,
          name: "Vendor",
          avatar_url: "https://cdn/v.png",
          last_active_at: null
        },
        costume: {
          id: 3,
          name: "Elsa",
          status: "ACTIVE",
          is_active: true,
          pricing_mode: "PER_DAY",
          base_price_per_day: 500,
          CostumeImages: [{ image_url: "/hero.jpg", is_primary: true }]
        }
      }
    ] as never);
    vi.mocked(Message.findAll).mockResolvedValue([] as never);
    vi.mocked(ConversationRead.findOne).mockResolvedValue(null as never);
    const service = new ConversationService();
    const rows = await service.listInbox(4);
    expect(rows[0].counterpart).toEqual(
      expect.objectContaining({
        id: 7,
        name: "Vendor",
        avatar_url: "https://cdn/v.png",
        profile_type: "vendor",
        profile_url: "/vendors/7"
      })
    );
    expect(rows[0].counterpart).not.toHaveProperty("email");
    expect(rows[0].costume).toEqual(
      expect.objectContaining({
        id: 3,
        name: "Elsa",
        primary_image: "/hero.jpg",
        detail_url: "/costumes/3"
      })
    );
  });

  it("lists legacy General inbox rows with costume null", async () => {
    vi.mocked(Conversation.findAll).mockResolvedValue([
      {
        id: 9,
        renter_user_id: 4,
        vendor_user_id: 7,
        costume_id: null,
        updated_at: new Date(),
        vendor: { id: 7, name: "Vendor", avatar_url: null, last_active_at: null }
      }
    ] as never);
    vi.mocked(Message.findAll).mockResolvedValue([] as never);
    vi.mocked(ConversationRead.findOne).mockResolvedValue(null as never);
    const service = new ConversationService();
    const rows = await service.listInbox(4);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(9);
    expect(rows[0].costume).toBeNull();
  });

  it("getHeaderForUser omits email from the counterpart", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7,
      costume_id: 3
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      email: "vendor@hidden.test",
      avatar_url: "https://cdn/v.png",
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    const service = new ConversationService();
    const header = await service.getHeaderForUser(1, 4);
    expect(header.conversation).toEqual(
      expect.objectContaining({ id: 1, costume_id: 3 })
    );
    expect(header.counterpart).toEqual(
      expect.objectContaining({
        id: 7,
        name: "Vendor",
        avatar_url: "https://cdn/v.png",
        profile_type: "vendor",
        profile_url: "/vendors/7"
      })
    );
    expect(header.counterpart).not.toHaveProperty("email");
    expect(JSON.stringify(header)).not.toMatch(/vendor@hidden\.test/);
  });

  it("includes counterpart is_online from the injected presence service", async () => {
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7,
      costume_id: 3
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    const presence = { isOnline: vi.fn((id: number) => Number(id) === 7) };
    const service = new ConversationService(presence);
    const header = await service.getHeaderForUser(1, 4);
    expect(header.counterpart.is_online).toBe(true);
    expect(presence.isOnline).toHaveBeenCalledWith(7);
  });

  it("defaults counterpart is_online to false without process-wide presence", async () => {
    const { presenceService } = await import("../realtime/presenceServiceSingleton");
    presenceService.connect(7, "sock-review");
    vi.mocked(Conversation.findByPk).mockResolvedValue({
      id: 1,
      renter_user_id: 4,
      vendor_user_id: 7,
      costume_id: 3
    } as never);
    vi.mocked(User.findByPk).mockResolvedValue({
      id: 7,
      name: "Vendor",
      avatar_url: null,
      last_active_at: null
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue({
      id: 3,
      name: "Elsa",
      owner_id: 7,
      status: "ACTIVE",
      is_active: true,
      pricing_mode: "PER_DAY",
      base_price_per_day: 500,
      CostumeImages: []
    } as never);
    const service = new ConversationService();
    const header = await service.getHeaderForUser(1, 4);
    expect(header.counterpart.is_online).toBe(false);
    presenceService.disconnect(7, "sock-review");
  });

  it("lists inbox counterpart is_online from presence", async () => {
    vi.mocked(Conversation.findAll).mockResolvedValue([
      {
        id: 1,
        renter_user_id: 4,
        vendor_user_id: 7,
        costume_id: null,
        updated_at: new Date(),
        vendor: { id: 7, name: "Vendor", avatar_url: null, last_active_at: null }
      }
    ] as never);
    vi.mocked(Message.findAll).mockResolvedValue([] as never);
    vi.mocked(ConversationRead.findOne).mockResolvedValue(null as never);
    const presence = { isOnline: vi.fn(() => false) };
    const service = new ConversationService(presence);
    const rows = await service.listInbox(4);
    expect(rows[0].counterpart.is_online).toBe(false);
    expect(presence.isOnline).toHaveBeenCalledWith(7);
  });

  it("lists unique counterpart user ids for presence fan-out", async () => {
    vi.mocked(Conversation.findAll).mockResolvedValue([
      { renter_user_id: 4, vendor_user_id: 7 },
      { renter_user_id: 4, vendor_user_id: 7 },
      { renter_user_id: 4, vendor_user_id: 9 }
    ] as never);
    const service = new ConversationService();
    await expect(service.listCounterpartIds(4)).resolves.toEqual([7, 9]);
    expect(Conversation.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.anything(),
        attributes: ["renter_user_id", "vendor_user_id"]
      })
    );
  });
});
