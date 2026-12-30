import { describe, expect, it } from "vitest";
import {
  assertNotSelf,
  isParticipant,
  parseOpenConversationRequest,
  unreadCount,
  keepCostumeTag,
  keepReservationTag,
  requireCostumeId,
  vendorHasCostumeOnReservation,
  firstVendorOwnedCostumeId,
  vendorOwnedCostumeIds,
  preferExistingOrFirstCostumeId,
  isPublicCostumeListing,
  toCostumeSummary,
  toCounterpart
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

describe("requireCostumeId", () => {
  it("returns a positive costume_id", () => {
    expect(requireCostumeId(3)).toBe(3);
  });

  it("throws when costume_id is missing or invalid", () => {
    expect(() => requireCostumeId(undefined)).toThrow(/costume_id is required/);
    expect(() => requireCostumeId(null)).toThrow(/costume_id is required/);
    expect(() => requireCostumeId(0)).toThrow(/costume_id is required/);
    expect(() => requireCostumeId(-1)).toThrow(/costume_id is required/);
  });
});

describe("vendorHasCostumeOnReservation", () => {
  const reservation = {
    user_id: 4,
    items: [
      { costume_id: 3, Costume: { id: 3, owner_id: 7 } },
      { costume_id: 9, Costume: { id: 9, owner_id: 7 } }
    ]
  };

  it("allows when the renter booked that vendor-owned costume", () => {
    expect(vendorHasCostumeOnReservation(reservation, 4, 7, 3)).toBe(true);
  });

  it("rejects when the costume is not on the reservation", () => {
    expect(vendorHasCostumeOnReservation(reservation, 4, 7, 99)).toBe(false);
  });

  it("rejects when the costume is owned by a different vendor", () => {
    expect(
      vendorHasCostumeOnReservation(
        { user_id: 4, items: [{ costume_id: 3, Costume: { id: 3, owner_id: 99 } }] },
        4,
        7,
        3
      )
    ).toBe(false);
  });

  it("rejects when the reservation belongs to another renter", () => {
    expect(vendorHasCostumeOnReservation(reservation, 1, 7, 3)).toBe(false);
  });

  it("rejects a missing reservation", () => {
    expect(vendorHasCostumeOnReservation(null, 4, 7, 3)).toBe(false);
  });
});

describe("firstVendorOwnedCostumeId", () => {
  it("returns the first item owned by the vendor", () => {
    expect(
      firstVendorOwnedCostumeId(
        {
          user_id: 4,
          items: [
            { Costume: { id: 11, owner_id: 99 } },
            { Costume: { id: 3, owner_id: 7 } },
            { Costume: { id: 9, owner_id: 7 } }
          ]
        },
        7
      )
    ).toBe(3);
  });

  it("returns null when the vendor owns none of the items", () => {
    expect(
      firstVendorOwnedCostumeId(
        { user_id: 4, items: [{ Costume: { id: 11, owner_id: 99 } }] },
        7
      )
    ).toBeNull();
  });
});

describe("preferExistingOrFirstCostumeId", () => {
  const reservation = {
    user_id: 4,
    items: [
      { Costume: { id: 3, owner_id: 7 } },
      { Costume: { id: 9, owner_id: 7 } }
    ]
  };

  it("returns the only vendor-owned costume without looking at existing threads", () => {
    expect(
      preferExistingOrFirstCostumeId(vendorOwnedCostumeIds(
        { user_id: 4, items: [{ Costume: { id: 3, owner_id: 7 } }] },
        7
      ), [{ costume_id: 99, updated_at: new Date("2026-09-03") }])
    ).toBe(3);
  });

  it("prefers the most recently updated matching conversation when several costumes are on the booking", () => {
    const ids = vendorOwnedCostumeIds(reservation, 7);
    expect(ids).toEqual([3, 9]);
    expect(
      preferExistingOrFirstCostumeId(ids, [
        { costume_id: 3, updated_at: new Date("2026-01-01") },
        { costume_id: 9, updated_at: new Date("2026-09-01") }
      ])
    ).toBe(9);
  });

  it("falls back to the first vendor-owned item when no matching thread exists", () => {
    expect(
      preferExistingOrFirstCostumeId(vendorOwnedCostumeIds(reservation, 7), [
        { costume_id: 99, updated_at: new Date("2026-09-01") }
      ])
    ).toBe(3);
  });

  it("returns null when the vendor owns none", () => {
    expect(preferExistingOrFirstCostumeId([], [])).toBeNull();
  });
});

describe("isPublicCostumeListing", () => {
  it("allows ACTIVE and is_active listings", () => {
    expect(isPublicCostumeListing({ status: "ACTIVE", is_active: true })).toBe(true);
  });

  it("rejects unpublished or inactive listings", () => {
    expect(isPublicCostumeListing({ status: "DRAFT", is_active: true })).toBe(false);
    expect(isPublicCostumeListing({ status: "HIDDEN", is_active: true })).toBe(false);
    expect(isPublicCostumeListing({ status: "FLAGGED", is_active: true })).toBe(false);
    expect(isPublicCostumeListing({ status: "ACTIVE", is_active: false })).toBe(false);
    expect(isPublicCostumeListing(null)).toBe(false);
  });
});

describe("toCostumeSummary", () => {
  it("returns null for a missing costume", () => {
    expect(toCostumeSummary(null)).toBeNull();
  });

  it("uses the primary image and a per-day price for an ACTIVE listing", () => {
    expect(
      toCostumeSummary(
        {
          id: 3,
          name: "Elsa",
          status: "ACTIVE",
          is_active: true,
          pricing_mode: "PER_DAY",
          base_price_per_day: 500
        },
        [
          { image_url: "/first.jpg", is_primary: false },
          { image_url: "/hero.jpg", is_primary: true }
        ]
      )
    ).toEqual({
      id: 3,
      name: "Elsa",
      primary_image: "/hero.jpg",
      price_or_status: "₱500 / day",
      detail_url: "/costumes/3"
    });
  });

  it("falls back to the first image and a package price", () => {
    expect(
      toCostumeSummary(
        {
          id: 8,
          name: "Thor",
          status: "ACTIVE",
          is_active: true,
          pricing_mode: "PACKAGE",
          package_price: 2000
        },
        [{ image_url: "/only.jpg", is_primary: false }]
      )
    ).toEqual({
      id: 8,
      name: "Thor",
      primary_image: "/only.jpg",
      price_or_status: "₱2000 package",
      detail_url: "/costumes/8"
    });
  });

  it("keeps identity for unavailable costumes and blanks the detail url", () => {
    expect(
      toCostumeSummary({
        id: 3,
        name: "Elsa",
        status: "HIDDEN",
        is_active: false,
        pricing_mode: "PER_DAY",
        base_price_per_day: 500
      })
    ).toEqual({
      id: 3,
      name: "Elsa",
      primary_image: null,
      price_or_status: "Unavailable",
      detail_url: null
    });
  });
});

describe("who you are talking to", () => {
  const shop = { id: 7, name: "Ana Cruz", VendorProfile: { business_name: "Hero Hub" } };

  it("names a shop by its trading name", () => {
    expect(toCounterpart(shop, 7, "vendor").name).toBe("Hero Hub");
    expect(toCounterpart({ ...shop, VendorProfile: null }, 7, "vendor").name).toBe("Ana Cruz");
  });

  it("names a renter by their own name, even if they also run a shop", () => {
    expect(toCounterpart(shop, 7, "renter").name).toBe("Ana Cruz");
  });
});
