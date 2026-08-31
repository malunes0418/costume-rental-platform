import { describe, expect, it } from "vitest";
import {
  assertNotSelf,
  isParticipant,
  parseOpenConversationRequest,
  unreadCount,
  keepCostumeTag,
  keepReservationTag
} from "./conversationRules";

describe("parseOpenConversationRequest", () => {
  it("parses renter open", () => {
    expect(parseOpenConversationRequest({ as: "renter", vendor_user_id: 7, costume_id: 3 })).toEqual({
      as: "renter",
      vendor_user_id: 7,
      renter_user_id: undefined,
      costume_id: 3,
      reservation_id: undefined
    });
  });

  it("parses vendor open", () => {
    expect(parseOpenConversationRequest({ as: "vendor", renter_user_id: 4, reservation_id: 25 })).toEqual({
      as: "vendor",
      vendor_user_id: undefined,
      renter_user_id: 4,
      costume_id: undefined,
      reservation_id: 25
    });
  });

  it("rejects missing as", () => {
    expect(() => parseOpenConversationRequest({ vendor_user_id: 1 })).toThrow(/as/);
  });
});

describe("assertNotSelf", () => {
  it("throws when renter equals vendor", () => {
    expect(() => assertNotSelf(9, 9)).toThrow(/yourself/);
  });
});

describe("isParticipant", () => {
  const conv = { renter_user_id: 1, vendor_user_id: 2 };
  it("allows renter and vendor", () => {
    expect(isParticipant(conv, 1)).toBe(true);
    expect(isParticipant(conv, 2)).toBe(true);
    expect(isParticipant(conv, 3)).toBe(false);
  });
});

describe("unreadCount", () => {
  const messages = [
    { id: 10, sender_id: 1 },
    { id: 11, sender_id: 2 },
    { id: 12, sender_id: 2 }
  ];
  it("counts others after last read", () => {
    expect(unreadCount(messages, 1, 10)).toBe(2);
    expect(unreadCount(messages, 1, null)).toBe(2);
    expect(unreadCount(messages, 2, null)).toBe(1);
    expect(unreadCount(messages, 1, 12)).toBe(0);
  });
});

describe("tags", () => {
  it("keeps costume when owner is the vendor", () => {
    expect(keepCostumeTag({ owner_id: 8 }, 8)).toBe(true);
    expect(keepCostumeTag({ owner_id: 8 }, 1)).toBe(false);
    expect(keepCostumeTag(null, 8)).toBe(false);
  });

  it("keeps reservation when renter and vendor match", () => {
    expect(
      keepReservationTag({ user_id: 1, vendor_owner_ids: [2, 2] }, 1, 2)
    ).toBe(true);
    expect(
      keepReservationTag({ user_id: 1, vendor_owner_ids: [9] }, 1, 2)
    ).toBe(false);
  });
});
