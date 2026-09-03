import { beforeEach, describe, expect, it, vi } from "vitest";
import { Op } from "sequelize";

vi.mock("../models/User", () => ({
  User: { findByPk: vi.fn() }
}));
vi.mock("../models/VendorProfile", () => ({
  VendorProfile: { findOne: vi.fn() }
}));
vi.mock("../models/Costume", () => ({
  Costume: { findAll: vi.fn() }
}));
vi.mock("../models/CostumeImage", () => ({
  CostumeImage: {}
}));
vi.mock("../models/Conversation", () => ({
  Conversation: { findOne: vi.fn() }
}));

import { User } from "../models/User";
import { VendorProfile } from "../models/VendorProfile";
import { Costume } from "../models/Costume";
import { Conversation } from "../models/Conversation";
import { PublicProfileService } from "./PublicProfileService";

const LAST_ACTIVE = new Date("2026-04-01T12:00:00.000Z");

function leakyVendorUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    name: "Sparkle Studio",
    email: "vendor-secret@example.com",
    password_hash: "hashed-password",
    avatar_url: "/avatars/7.png",
    last_active_at: LAST_ACTIVE,
    vendor_status: "APPROVED",
    role: "USER",
    push_token: "secret-push",
    toJSON() {
      return { ...this };
    },
    get() {
      return { ...this };
    },
    ...overrides
  };
}

function leakyVendorProfile() {
  return {
    user_id: 7,
    business_name: "Sparkle Studio",
    bio: "Cosplay rentals",
    id_document_url: "/uploads/ids/passport.png",
    review_note: "Looks legit",
    reviewed_at: new Date("2026-01-02"),
    toJSON() {
      return { ...this };
    },
    get() {
      return { ...this };
    }
  };
}

function expectBothCounterpartPairings(viewerId: number, targetId: number) {
  expect(Conversation.findOne).toHaveBeenCalled();
  const arg = vi.mocked(Conversation.findOne).mock.calls[0][0] as {
    where?: { [key: symbol]: Array<{ renter_user_id: number; vendor_user_id: number }> };
  };
  const or = arg.where?.[Op.or];
  expect(or).toEqual(
    expect.arrayContaining([
      { renter_user_id: viewerId, vendor_user_id: targetId },
      { renter_user_id: targetId, vendor_user_id: viewerId }
    ])
  );
  expect(or).toHaveLength(2);
}

function leakyRenterUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 4,
    name: "Casey",
    email: "renter-secret@example.com",
    password_hash: "hashed-password",
    avatar_url: "/avatars/4.png",
    last_active_at: LAST_ACTIVE,
    vendor_status: "NONE",
    role: "USER",
    phone: "09171234567",
    toJSON() {
      return { ...this };
    },
    get() {
      return { ...this };
    },
    ...overrides
  };
}

describe("PublicProfileService.getVendor", () => {
  const service = new PublicProfileService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(VendorProfile.findOne).mockResolvedValue(leakyVendorProfile() as never);
    vi.mocked(Costume.findAll).mockResolvedValue([
      {
        id: 3,
        name: "Elsa",
        status: "ACTIVE",
        is_active: true,
        pricing_mode: "PER_DAY",
        base_price_per_day: 500,
        CostumeImages: [{ image_url: "/hero.jpg", is_primary: true }]
      }
    ] as never);
  });

  it("returns a whitelisted public vendor payload without private fields", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(leakyVendorUser() as never);

    const result = await service.getVendor(7);
    const json = JSON.stringify(result);

    expect(result).toEqual({
      id: 7,
      name: "Sparkle Studio",
      avatar_url: "/avatars/7.png",
      business_name: "Sparkle Studio",
      bio: "Cosplay rentals",
      last_active_at: LAST_ACTIVE,
      is_online: false,
      profile_url: "/vendors/7",
      costumes: [
        {
          id: 3,
          name: "Elsa",
          primary_image: "/hero.jpg",
          price_or_status: "₱500 / day",
          detail_url: "/costumes/3"
        }
      ]
    });
    expect(json).not.toContain("vendor-secret@example.com");
    expect(json).not.toMatch(/email/i);
    expect(json).not.toContain("id_document");
    expect(json).not.toContain("review_note");
    expect(json).not.toContain("/vendor/");
    expect(json).not.toMatch(/payment/i);
    expect(json).not.toContain("hashed-password");
    expect(json).not.toContain("Looks legit");
  });

  it("throws Vendor not found for an unapproved vendor", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(
      leakyVendorUser({ vendor_status: "PENDING" }) as never
    );

    await expect(service.getVendor(7)).rejects.toThrow("Vendor not found");
    expect(VendorProfile.findOne).not.toHaveBeenCalled();
    expect(Costume.findAll).not.toHaveBeenCalled();
  });

  it("throws Vendor not found when the user is missing", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(null);

    await expect(service.getVendor(7)).rejects.toThrow("Vendor not found");
  });

  it("sets is_online true when presence says the vendor is online", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(leakyVendorUser() as never);
    const presence = { isOnline: vi.fn((id: number) => Number(id) === 7) };
    const onlineService = new PublicProfileService(presence);

    const result = await onlineService.getVendor(7);

    expect(result.is_online).toBe(true);
    expect(presence.isOnline).toHaveBeenCalledWith(7);
  });

  it("sets is_online false when presence says the vendor is offline", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(leakyVendorUser() as never);
    const presence = { isOnline: vi.fn(() => false) };
    const offlineService = new PublicProfileService(presence);

    const result = await offlineService.getVendor(7);

    expect(result.is_online).toBe(false);
  });

  it("defaults is_online to false without process-wide presence", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(leakyVendorUser() as never);
    const { presenceService } = await import("../realtime/presenceServiceSingleton");
    presenceService.connect(7, "sock-review");

    const result = await service.getVendor(7);

    expect(result.is_online).toBe(false);
    presenceService.disconnect(7, "sock-review");
  });

  it("loads a capped set of public listings with primary images only", async () => {
    vi.mocked(User.findByPk).mockResolvedValue(leakyVendorUser() as never);
    await service.getVendor(7);

    expect(Costume.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { owner_id: 7, status: "ACTIVE", is_active: true },
        limit: 24,
        order: [["updated_at", "DESC"]]
      })
    );
    const args = vi.mocked(Costume.findAll).mock.calls[0][0] as {
      include: Array<{ where?: { is_primary?: boolean } }>;
    };
    expect(args.include[0].where).toEqual({ is_primary: true });
  });
});

describe("PublicProfileService.getRenter", () => {
  const service = new PublicProfileService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(User.findByPk).mockResolvedValue(leakyRenterUser() as never);
    vi.mocked(Conversation.findOne).mockResolvedValue(null);
  });

  it("returns the placeholder when the viewer is the target", async () => {
    const result = await service.getRenter(4, 4);

    expect(Conversation.findOne).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: 4,
      name: "Casey",
      avatar_url: "/avatars/4.png",
      last_active_at: LAST_ACTIVE,
      is_online: false,
      profile_url: "/users/4",
      placeholder: true
    });
    const json = JSON.stringify(result);
    expect(json).not.toContain("renter-secret@example.com");
    expect(json).not.toMatch(/email/i);
    expect(json).not.toContain("09171234567");
    expect(json).not.toMatch(/payment/i);
  });

  it("sets is_online from presence for a conversation counterpart", async () => {
    vi.mocked(Conversation.findOne).mockResolvedValue({ id: 1 } as never);
    const presence = { isOnline: vi.fn((id: number) => Number(id) === 4) };
    const onlineService = new PublicProfileService(presence);

    const result = await onlineService.getRenter(9, 4);

    expect(result.is_online).toBe(true);
    expect(presence.isOnline).toHaveBeenCalledWith(4);
  });

  it("includes last_active_at for a conversation counterpart", async () => {
    vi.mocked(Conversation.findOne).mockResolvedValue({ id: 1 } as never);

    const result = await service.getRenter(9, 4);

    expect(result.last_active_at).toEqual(LAST_ACTIVE);
    expect(result.placeholder).toBe(true);
    expect(result.profile_url).toBe("/users/4");
    expectBothCounterpartPairings(9, 4);
  });

  it("treats a string BIGINT viewer id as self", async () => {
    const result = await service.getRenter("4" as unknown as number, 4);

    expect(Conversation.findOne).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: 4, placeholder: true, profile_url: "/users/4" });
  });

  it("treats a string BIGINT viewer id as a counterpart when a conversation exists", async () => {
    vi.mocked(Conversation.findOne).mockResolvedValue({ id: 1 } as never);

    const result = await service.getRenter("9" as unknown as number, 4);

    expect(result).toMatchObject({ id: 4, placeholder: true, last_active_at: LAST_ACTIVE });
    expectBothCounterpartPairings(9, 4);
  });

  it("throws Profile not found for a stranger before building a payload", async () => {
    await expect(service.getRenter(99, 4)).rejects.toThrow("Profile not found");
    expect(User.findByPk).not.toHaveBeenCalled();
  });

  it("throws Profile not found when the target user is missing", async () => {
    vi.mocked(Conversation.findOne).mockResolvedValue({ id: 1 } as never);
    vi.mocked(User.findByPk).mockResolvedValue(null);

    await expect(service.getRenter(9, 4)).rejects.toThrow("Profile not found");
  });

  it("still returns the renter placeholder when the target is an approved vendor", async () => {
    vi.mocked(Conversation.findOne).mockResolvedValue({ id: 1 } as never);
    vi.mocked(User.findByPk).mockResolvedValue(
      leakyRenterUser({ vendor_status: "APPROVED", name: "Sparkle Studio" }) as never
    );

    const result = await service.getRenter(9, 4);

    expect(result.placeholder).toBe(true);
    expect(result.profile_url).toBe("/users/4");
    expect(result).not.toHaveProperty("business_name");
    expect(result).not.toHaveProperty("costumes");
  });
});
