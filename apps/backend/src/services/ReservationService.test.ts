import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/db", () => ({
  sequelize: {
    transaction: vi.fn(async (callback: (t: { LOCK: { UPDATE: string } }) => Promise<unknown>) =>
      callback({ LOCK: { UPDATE: "UPDATE" } })
    )
  }
}));
vi.mock("./NotificationService", () => ({
  NotificationService: class {
    create = vi.fn(async () => ({}));
  }
}));
vi.mock("./FulfillmentService", () => ({
  FulfillmentService: class {}
}));
vi.mock("./HandoffService", () => ({
  HandoffService: class {}
}));
vi.mock("../models/Reservation", () => ({
  Reservation: { findByPk: vi.fn(), findOne: vi.fn(), findAll: vi.fn(), create: vi.fn() }
}));
vi.mock("../models/ReservationItem", () => ({
  ReservationItem: { create: vi.fn(), destroy: vi.fn() }
}));
vi.mock("../models/Costume", () => ({
  Costume: { findByPk: vi.fn() }
}));
vi.mock("../models/CostumeImage", () => ({ CostumeImage: {} }));
vi.mock("../models/Payment", () => ({
  Payment: { findAll: vi.fn() }
}));
vi.mock("../models/User", () => ({
  User: { findByPk: vi.fn() }
}));
vi.mock("../models/VendorProfile", () => ({ VendorProfile: {} }));

import { Costume } from "../models/Costume";
import { Reservation } from "../models/Reservation";
import { User } from "../models/User";
import { ReservationService } from "./ReservationService";

function bookableCostume(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    owner_id: 7,
    is_active: true,
    status: "ACTIVE",
    name: "Elsa",
    pricing_mode: "PER_DAY",
    base_price_per_day: 500,
    package_price: null,
    package_included_days: null,
    package_unused_day_discount: null,
    package_extra_day_charge: null,
    stock: 3,
    ...overrides
  };
}

describe("ReservationService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects adding an inactive costume to the cart", async () => {
    vi.mocked(Costume.findByPk).mockResolvedValue(
      bookableCostume({ is_active: false }) as never
    );
    const service = new ReservationService();
    await expect(service.addCostumeToCart(4, { costumeId: 10, quantity: 1 })).rejects.toThrow(
      "Costume is not available for booking"
    );
  });

  it("rejects adding a non-ACTIVE costume to the cart", async () => {
    vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume({ status: "DRAFT" }) as never);
    const service = new ReservationService();
    await expect(service.addCostumeToCart(4, { costumeId: 10, quantity: 1 })).rejects.toThrow(
      "Costume is not available for booking"
    );
  });

  it("checkouts a CART reservation to PENDING_PAYMENT", async () => {
    const save = vi.fn(async () => undefined);
    const reservation = {
      id: 55,
      user_id: 4,
      status: "CART",
      vendor_status: "NOT_REQUIRED",
      start_date: "2026-10-01",
      end_date: "2026-10-03",
      fulfillment: { id: 1 },
      items: [{ costume_id: 10, quantity: 1, Costume: { owner_id: 7, name: "Elsa" } }],
      save
    };
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4, name: "Cay" } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue(reservation as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([] as never);
    vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume() as never);
    const service = new ReservationService();
    const result = await service.checkout(4, { reservationId: 55 });
    expect(result.status).toBe("PENDING_PAYMENT");
    expect(save).toHaveBeenCalled();
  });

  it("refuses checkout when the costume has a blocking overlap", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4, name: "Cay" } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue({
      id: 55,
      user_id: 4,
      status: "CART",
      vendor_status: "NOT_REQUIRED",
      start_date: "2026-10-01",
      end_date: "2026-10-03",
      fulfillment: { id: 1 },
      items: [{ costume_id: 10, quantity: 1, Costume: { owner_id: 7, name: "Elsa" } }],
      save: vi.fn(async () => undefined)
    } as never);
    vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume() as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([
      { items: [{ costume_id: 10, quantity: 3 }] }
    ] as never);
    const service = new ReservationService();
    await expect(service.checkout(4, { reservationId: 55 })).rejects.toThrow(
      "Insufficient availability for selected dates"
    );
  });

  it("refuses checkout without rental dates", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4 } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue({
      id: 55,
      user_id: 4,
      status: "CART",
      start_date: null,
      end_date: null,
      fulfillment: { id: 1 },
      items: []
    } as never);
    const service = new ReservationService();
    await expect(service.checkout(4, { reservationId: 55 })).rejects.toThrow(
      "Rental dates are required before checkout"
    );
  });

  it("refuses checkout without fulfillment", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4 } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue({
      id: 55,
      user_id: 4,
      status: "CART",
      start_date: "2026-10-01",
      end_date: "2026-10-03",
      fulfillment: null,
      items: []
    } as never);
    const service = new ReservationService();
    await expect(service.checkout(4, { reservationId: 55 })).rejects.toThrow(
      "Fulfillment selection is required before checkout"
    );
  });
});
