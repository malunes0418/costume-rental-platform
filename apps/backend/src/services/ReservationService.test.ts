import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { suggestSelection, prepareReservationFulfillment, upsertReservationFulfillment } = vi.hoisted(() => ({
  suggestSelection: vi.fn(),
  prepareReservationFulfillment: vi.fn(),
  upsertReservationFulfillment: vi.fn()
}));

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
  FulfillmentService: class {
    suggestSelection = suggestSelection;
    prepareReservationFulfillment = prepareReservationFulfillment;
    upsertReservationFulfillment = upsertReservationFulfillment;
  }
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
vi.mock("./checkoutTerms", () => ({
  checkoutMethodForShop: vi.fn(async () => "PAYMONGO"),
  effectiveCheckoutMethod: vi.fn(() => "PAYMONGO"),
  depositDue: vi.fn(async () => 500)
}));
vi.mock("./refunds/bookingCancellationSingleton", () => ({
  bookingCancellationService: { cancelByRenter: vi.fn() }
}));
vi.mock("./refunds/RefundService", () => ({ presentRefundForParticipants: vi.fn((refund) => refund) }));
vi.mock("../models/Costume", () => ({
  Costume: { findByPk: vi.fn() }
}));
vi.mock("../models/ReservationFulfillment", () => ({ ReservationFulfillment: { destroy: vi.fn() } }));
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
import { ReservationItem } from "../models/ReservationItem";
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
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-09-15T04:00:00Z") });
  });
  afterEach(() => vi.useRealTimers());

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
    expect(result).toMatchObject({ checkout_method: "PAYMONGO", deposit_amount: 500 });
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
      { start_date: "2026-10-03", end_date: "2026-10-05", items: [{ costume_id: 10, quantity: 3 }] }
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

  it("locks the costume and checks its dates in the same transaction as checkout", async () => {
    const save = vi.fn(async () => undefined);
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4 } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue({
      id: 55,
      user_id: 4,
      status: "CART",
      start_date: "2026-10-01",
      end_date: "2026-10-03",
      fulfillment: { id: 1 },
      items: [{ costume_id: 10, quantity: 1 }],
      save
    } as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([] as never);
    vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume() as never);
    await new ReservationService().checkout(4, { reservationId: 55 });
    const transaction = expect.objectContaining({ LOCK: { UPDATE: "UPDATE" } });
    expect(Costume.findByPk).toHaveBeenCalledWith(10, { transaction, lock: "UPDATE" });
    expect(Reservation.findAll).toHaveBeenCalledWith(expect.objectContaining({ transaction }));
    expect(save).toHaveBeenCalledWith({ transaction });
  });

  it("refuses checkout once the first day has passed", async () => {
    vi.mocked(User.findByPk).mockResolvedValue({ id: 4 } as never);
    vi.mocked(Reservation.findOne).mockResolvedValue({
      id: 55,
      status: "CART",
      start_date: "2026-09-14",
      end_date: "2026-09-16",
      fulfillment: { id: 1 },
      items: []
    } as never);
    await expect(new ReservationService().checkout(4, { reservationId: 55 })).rejects.toThrow("already passed");
  });

  describe("adding with a wear date", () => {
    function cartRow() {
      const row = {
        id: 60,
        total_price: 0,
        start_date: null as string | null,
        end_date: null as string | null,
        save: vi.fn(async () => undefined),
        toJSON: () => ({ id: 60 })
      };
      const item = { costume_id: 10, quantity: 1, subtotal: 0, save: vi.fn(async () => undefined) };
      vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume() as never);
      vi.mocked(Reservation.findOne).mockResolvedValue(null as never);
      vi.mocked(Reservation.findAll).mockResolvedValue([] as never);
      vi.mocked(Reservation.create).mockResolvedValue(row as never);
      vi.mocked(Reservation.findByPk).mockResolvedValue(row as never);
      vi.mocked(ReservationItem.create).mockResolvedValue(item as never);
      return row;
    }

    it("books the day before to the day after, with the renter's usual delivery", async () => {
      const row = cartRow();
      suggestSelection.mockResolvedValue({ outbound_method: "DELIVERY" });
      prepareReservationFulfillment.mockResolvedValue({ outbound_fee: 120, return_fee: 120 });
      await new ReservationService().addCostumeToCart(4, { costumeId: 10, wearDate: "2026-10-31" });
      expect(row).toMatchObject({ start_date: "2026-10-30", end_date: "2026-11-01", total_price: 1740 });
      expect(upsertReservationFulfillment).toHaveBeenCalledWith(60, { outbound_fee: 120, return_fee: 120 });
    });

    it("keeps the dates and leaves delivery open when the renter has no address yet", async () => {
      const row = cartRow();
      suggestSelection.mockResolvedValue(null);
      await new ReservationService().addCostumeToCart(4, { costumeId: 10, wearDate: "2026-10-31" });
      expect(row.total_price).toBe(1500);
      expect(upsertReservationFulfillment).not.toHaveBeenCalled();
    });

    it("adds nothing to the cart when the day is taken", async () => {
      cartRow();
      vi.mocked(Reservation.findAll).mockResolvedValue([
        { start_date: "2026-11-01", end_date: "2026-11-02", items: [{ quantity: 3 }] }
      ] as never);
      await expect(
        new ReservationService().addCostumeToCart(4, { costumeId: 10, wearDate: "2026-10-31" })
      ).rejects.toThrow("Insufficient availability");
      expect(Reservation.create).not.toHaveBeenCalled();
    });
  });

  it("lists full days without saying who booked them", async () => {
    vi.mocked(Costume.findByPk).mockResolvedValue(bookableCostume({ stock: 1 }) as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([
      { user_id: 4, start_date: "2026-10-01", end_date: "2026-10-02", items: [{ quantity: 1 }] }
    ] as never);
    const result = await new ReservationService().bookedDaysForCostumeRoute(
      { id: "10" },
      { from: "2026-09-30", to: "2026-10-05" }
    );
    expect(result).toEqual({ from: "2026-09-30", to: "2026-10-05", days: ["2026-10-01", "2026-10-02"] });
  });
});
