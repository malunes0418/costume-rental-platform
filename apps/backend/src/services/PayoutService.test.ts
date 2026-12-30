import { describe, expect, it, vi, beforeEach } from "vitest";
import { shareForReservation, sumEarningBuckets } from "./PayoutService";

const { findByPk } = vi.hoisted(() => ({
  findByPk: vi.fn()
}));

vi.mock("../config/db", () => ({
  sequelize: {
    transaction: vi.fn(async (fn: (t: unknown) => Promise<unknown>) => fn({ LOCK: { UPDATE: "UPDATE" } }))
  }
}));

vi.mock("./PlatformSettingsService", () => ({
  platformSettingsService: {
    getFeeRate: vi.fn(async () => 0.1)
  }
}));

vi.mock("./AdminAuditService", () => ({
  adminAuditService: {
    record: vi.fn(async () => ({}))
  }
}));

vi.mock("../models/Reservation", () => ({
  Reservation: { findAll: vi.fn(async () => []) }
}));

vi.mock("../models/ReservationItem", () => ({
  ReservationItem: {}
}));

vi.mock("../models/Dispute", () => ({ Dispute: {} }));
vi.mock("../models/CostumeImage", () => ({ CostumeImage: {} }));
vi.mock("../models/Costume", () => ({
  Costume: {}
}));

vi.mock("../models/User", () => ({
  User: { findByPk: vi.fn() }
}));

vi.mock("../models/VendorProfile", () => ({
  VendorProfile: {}
}));

vi.mock("../models/VendorPaymentMethod", () => ({
  VendorPaymentMethod: { findOne: vi.fn(), findAll: vi.fn() }
}));

vi.mock("../models/VendorEarningEntry", () => ({
  VendorEarningEntry: {
    findByPk,
    findOne: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn()
  }
}));

vi.mock("../models/VendorPayout", () => ({
  VendorPayout: {
    create: vi.fn(),
    findByPk: vi.fn(),
    findAndCountAll: vi.fn(),
    findAll: vi.fn(),
    count: vi.fn()
  }
}));

import { PayoutService } from "./PayoutService";
import { adminAuditService } from "./AdminAuditService";

describe("PayoutService fee math helpers via sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("holds and releases available entries", async () => {
    const entry = {
      id: 11,
      status: "AVAILABLE",
      updated_at: new Date(),
      save: vi.fn(async function (this: any) {
        return this;
      }),
      toJSON() {
        return { id: this.id, status: this.status };
      }
    };

    findByPk.mockResolvedValue(entry);

    const service = new PayoutService();
    const held = await service.setEntryHold(11, true, 1, "fraud check");
    expect(held.status).toBe("HELD");
    expect(adminAuditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "payout.entry_hold" })
    );

    entry.status = "HELD";
    const released = await service.setEntryHold(11, false, 1);
    expect(released.status).toBe("AVAILABLE");
  });

  it("rejects hold on non-available entries", async () => {
    findByPk.mockResolvedValue({
      id: 2,
      status: "PAID",
      save: vi.fn()
    });

    const service = new PayoutService();
    await expect(service.setEntryHold(2, true, 1)).rejects.toThrow(/available\/pending/);
  });
});

describe("sumEarningBuckets", () => {
  it("adds nets when the ledger vendor id is a string and the user id is a number", () => {
    const buckets = sumEarningBuckets(
      [11],
      [
        { vendor_id: "11", status: "AVAILABLE", net_amount: "54.00", gross_amount: "60.00" },
        { vendor_id: "11", status: "AVAILABLE", net_amount: "82.80", gross_amount: "92.00" }
      ]
    );
    expect(buckets.get(11)?.available).toBeCloseTo(136.8);
  });
});

describe("shareForReservation", () => {
  const booking = {
    total_price: "1740.00",
    fulfillment: { outbound_fee: "120.00", return_fee: "120.00" },
    adjustments: [
      { status: "PAID", amount: "100.00" },
      { status: "WAIVED", amount: "900.00" }
    ],
    refunds: [{ purpose: "DEPOSIT", amount: "500.00" }],
    deliveryOrders: []
  };

  it("keeps deposits and waived extras out of the shop's earnings", () => {
    expect(shareForReservation(booking, 0.1)).toMatchObject({ rental: 1500, extras: 100, courier: 240, fee: 160, net: 1680 });
  });

  it("keeps back courier money only for legs SnapCos really booked", () => {
    const deliveryOrders = [
      { leg: "OUTBOUND", status: "COMPLETED" },
      { leg: "RETURN", status: "CANCELED" }
    ];
    expect(shareForReservation({ ...booking, deliveryOrders }, 0.1)).toMatchObject({ courier: 120, platformCourier: 120 });
  });
});
