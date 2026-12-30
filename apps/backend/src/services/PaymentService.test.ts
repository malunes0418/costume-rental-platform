import { beforeEach, describe, expect, it, vi } from "vitest";

const lockTx = { LOCK: { UPDATE: "UPDATE" } };

vi.mock("../config/db", () => ({
  sequelize: {
    transaction: vi.fn(async (fn: (t: typeof lockTx) => Promise<unknown>) => fn(lockTx))
  }
}));
vi.mock("../middleware/uploadMiddleware", () => ({
  uploadPublicPath: vi.fn(() => "/uploads/proof/a.png")
}));
vi.mock("./NotificationService", () => ({
  NotificationService: class {
    create = vi.fn(async () => ({}));
  }
}));
vi.mock("../models/Payment", () => ({
  Payment: { create: vi.fn(), findByPk: vi.fn(), findAll: vi.fn(), findOne: vi.fn() }
}));
vi.mock("../models/Reservation", () => ({
  Reservation: { findOne: vi.fn(), findAll: vi.fn() }
}));
vi.mock("../models/ReservationItem", () => ({ ReservationItem: {} }));
vi.mock("../models/Costume", () => ({ Costume: {} }));
vi.mock("../models/ReservationAdjustment", () => ({
  ReservationAdjustment: { findByPk: vi.fn() }
}));

import { Payment } from "../models/Payment";
import { Reservation } from "../models/Reservation";
import { ReservationAdjustment } from "../models/ReservationAdjustment";
import { PaymentService } from "./PaymentService";
import { NotificationService } from "./NotificationService";

const file = { path: "/tmp/a.png", originalname: "a.png" };

function reservationRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 55,
    user_id: 4,
    status: "PENDING_PAYMENT",
    vendor_status: "NOT_REQUIRED",
    total_price: 1500,
    items: [{ Costume: { id: 10, name: "Elsa", owner_id: 7 } }],
    save: vi.fn(async () => undefined),
    ...overrides
  };
}

describe("PaymentService", () => {
  let service: PaymentService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PaymentService(new NotificationService());
  });

  it("uploadProof creates a PENDING initial payment for the renter", async () => {
    const reservation = reservationRow();
    vi.mocked(Reservation.findOne).mockResolvedValue(reservation as never);
    vi.mocked(Payment.findAll).mockResolvedValue([] as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([reservationRow()] as never);
    vi.mocked(Payment.create).mockResolvedValue({
      id: 9,
      reservation_ids: [55],
      user_id: 4,
      amount: 1500,
      proof_url: "/uploads/proof/a.png",
      status: "PENDING",
      payment_purpose: "INITIAL_RESERVATION",
      toJSON() {
        return { ...this };
      }
    } as never);

    const result = await service.uploadProof(4, { reservationIds: "[55]", amount: 1500 }, file);
    expect(result.status).toBe("PENDING");
    expect(reservation.status).toBe("PENDING_PAYMENT");
    expect(Payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        reservation_ids: [55],
        payment_purpose: "INITIAL_RESERVATION",
        status: "PENDING"
      })
    );
  });

  it("uploadProof refuses a receipt for a shop that takes PayMongo, and expects the deposit too", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(reservationRow({ checkout_method: "PAYMONGO" }) as never);
    await expect(service.uploadProof(4, { reservationIds: "[55]" }, file)).rejects.toThrow("through PayMongo");

    vi.mocked(Reservation.findOne).mockResolvedValue(
      reservationRow({ checkout_method: "RECEIPT", deposit_amount: "500.00" }) as never
    );
    vi.mocked(Payment.findAll).mockResolvedValue([] as never);
    await expect(service.uploadProof(4, { reservationIds: "[55]", amount: 1500 }, file)).rejects.toThrow("does not match");
  });

  it("uploadProof rejects another user's reservation", async () => {
    vi.mocked(Reservation.findOne).mockResolvedValue(null);
    await expect(
      service.uploadProof(4, { reservationIds: "[55]" }, file)
    ).rejects.toThrow("Reservation 55 not found");
  });

  it("vendorReview APPROVED moves PENDING_PAYMENT to PENDING_VENDOR_REVIEW", async () => {
    const paymentSave = vi.fn(async () => undefined);
    const res = reservationRow();
    vi.mocked(Payment.findByPk).mockResolvedValue({
      id: 9,
      status: "PENDING",
      proof_url: "/uploads/proof/a.png",
      reservation_ids: [55],
      user_id: 4,
      payment_purpose: "INITIAL_RESERVATION",
      reservation_adjustment_id: null,
      notes: "",
      save: paymentSave,
      toJSON() {
        return { id: 9, status: this.status, proof_url: this.proof_url };
      }
    } as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([res] as never);

    const result = await service.vendorReview(7, { paymentId: 9, status: "APPROVED" });
    expect(res.status).toBe("PENDING_VENDOR_REVIEW");
    expect(result.payment.status).toBe("APPROVED");
  });

  it("vendorReview APPROVED on surcharge moves AWAITING_SURCHARGE_PAYMENT to CONFIRMED", async () => {
    const res = reservationRow({ status: "AWAITING_SURCHARGE_PAYMENT" });
    const adjSave = vi.fn(async () => undefined);
    vi.mocked(Payment.findByPk).mockResolvedValue({
      id: 11,
      status: "PENDING",
      proof_url: "/uploads/proof/a.png",
      reservation_ids: [55],
      user_id: 4,
      payment_purpose: "RESERVATION_ADJUSTMENT",
      reservation_adjustment_id: 3,
      notes: "",
      save: vi.fn(async () => undefined),
      toJSON() {
        return { id: 11, status: this.status, proof_url: this.proof_url };
      }
    } as never);
    vi.mocked(ReservationAdjustment.findByPk).mockResolvedValue({
      id: 3,
      status: "PENDING",
      save: adjSave
    } as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([res] as never);

    await service.vendorReview(7, { paymentId: 11, status: "APPROVED" });
    expect(res.status).toBe("CONFIRMED");
    expect(adjSave).toHaveBeenCalled();
  });

  it("vendorReview REJECTED leaves reservation status unchanged", async () => {
    const res = reservationRow();
    const payment = {
      id: 9,
      status: "PENDING",
      proof_url: "/uploads/proof/a.png",
      reservation_ids: [55],
      user_id: 4,
      payment_purpose: "INITIAL_RESERVATION",
      reservation_adjustment_id: null,
      notes: "",
      save: vi.fn(async () => undefined),
      toJSON() {
        return { id: 9, status: this.status, proof_url: this.proof_url };
      }
    };
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([res] as never);

    await service.vendorReview(7, { paymentId: 9, status: "REJECTED" });
    expect(payment.status).toBe("REJECTED");
    expect(res.status).toBe("PENDING_PAYMENT");
  });

  it("vendorReview throws when payment is not PENDING", async () => {
    vi.mocked(Payment.findByPk).mockResolvedValue({
      id: 9,
      status: "APPROVED",
      proof_url: "/uploads/proof/a.png",
      reservation_ids: [55]
    } as never);
    await expect(service.vendorReview(7, { paymentId: 9, status: "APPROVED" })).rejects.toThrow(
      "Payment has already been reviewed"
    );
  });

  it("vendorReview rejects a vendor who does not own the items", async () => {
    vi.mocked(Payment.findByPk).mockResolvedValue({
      id: 9,
      status: "PENDING",
      proof_url: "/uploads/proof/a.png",
      reservation_ids: [55],
      payment_purpose: "INITIAL_RESERVATION",
      reservation_adjustment_id: null
    } as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([
      reservationRow({ items: [{ Costume: { owner_id: 99 } }] })
    ] as never);
    await expect(service.vendorReview(7, { paymentId: 9, status: "APPROVED" })).rejects.toThrow(
      "Payment not found or unauthorized"
    );
  });

  it("approveCapturedPayment settles a PayMongo payment that has no receipt file", async () => {
    const res = reservationRow();
    const payment = {
      id: 9,
      status: "PENDING",
      proof_url: null,
      reservation_ids: [55],
      user_id: 4,
      payment_purpose: "INITIAL_RESERVATION",
      reservation_adjustment_id: null,
      notes: "",
      save: vi.fn(async () => undefined),
      toJSON() {
        return { id: 9, status: this.status, proof_url: null };
      }
    };
    vi.mocked(Payment.findByPk).mockResolvedValue(payment as never);
    vi.mocked(Reservation.findAll).mockResolvedValue([res] as never);

    const result = await service.approveCapturedPayment(9, "PayMongo payment pay_1");

    expect(result.alreadySettled).toBe(false);
    expect(res.status).toBe("PENDING_VENDOR_REVIEW");
    expect(payment.status).toBe("APPROVED");
    expect(payment.notes).toBe("PayMongo payment pay_1");
  });

  it("approveCapturedPayment is idempotent when PayMongo retries a settled payment", async () => {
    vi.mocked(Payment.findByPk).mockResolvedValue({
      id: 9,
      status: "APPROVED",
      reservation_ids: [55],
      toJSON() {
        return { id: 9, status: "APPROVED" };
      }
    } as never);

    const result = await service.approveCapturedPayment(9, "again");
    expect(result.alreadySettled).toBe(true);
    expect(Reservation.findAll).not.toHaveBeenCalled();
  });
});
