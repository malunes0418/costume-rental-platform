import { Op, type WhereOptions } from "sequelize";
import { sequelize } from "../config/db";
import { Reservation } from "../models/Reservation";
import { ReservationItem } from "../models/ReservationItem";
import { Costume } from "../models/Costume";
import { CostumeImage } from "../models/CostumeImage";
import { Dispute } from "../models/Dispute";
import { User } from "../models/User";
import { VendorProfile } from "../models/VendorProfile";
import { VendorPaymentMethod } from "../models/VendorPaymentMethod";
import {
  VendorEarningEntry,
  type VendorEarningEntryStatus
} from "../models/VendorEarningEntry";
import { VendorPayout, type VendorPayoutPaymentMethodSnapshot } from "../models/VendorPayout";
import { shopShare } from "../domain/bookingMoney";
import { getPagination } from "../utils/pagination";
import { adminAuditService } from "./AdminAuditService";
import { platformSettingsService } from "./PlatformSettingsService";

const ELIGIBLE_STATUSES = ["COMPLETED"] as const;
const HOLDABLE: VendorEarningEntryStatus[] = ["AVAILABLE", "PENDING"];

function money(n: number) {
  return Math.round(n * 100) / 100;
}

export type EarningBucket = {
  available: number;
  held: number;
  pending_payout: number;
  paid: number;
  gross: number;
};

/** Ledger vendor ids can arrive as strings from BIGINT columns. Match them numerically. */
export function sumEarningBuckets(
  vendorIds: Array<number | string>,
  entries: Array<{
    vendor_id: number | string;
    status: string;
    net_amount: number | string;
    gross_amount: number | string;
  }>
): Map<number, EarningBucket> {
  const byVendor = new Map<number, EarningBucket>();
  for (const id of vendorIds) {
    const key = Number(id);
    if (!Number.isFinite(key)) continue;
    byVendor.set(key, { available: 0, held: 0, pending_payout: 0, paid: 0, gross: 0 });
  }
  for (const entry of entries) {
    const bucket = byVendor.get(Number(entry.vendor_id));
    if (!bucket) continue;
    const net = Number(entry.net_amount);
    const gross = Number(entry.gross_amount);
    if (Number.isFinite(gross)) bucket.gross += gross;
    if (!Number.isFinite(net)) continue;
    if (entry.status === "AVAILABLE") bucket.available += net;
    else if (entry.status === "HELD") bucket.held += net;
    else if (entry.status === "INCLUDED_IN_PAYOUT") bucket.pending_payout += net;
    else if (entry.status === "PAID") bucket.paid += net;
  }
  return byVendor;
}

const CANCELLED_DELIVERY = new Set(["CANCELED", "CANCELLED", "FAILED", "REJECTED", "EXPIRED"]);

export function shareForReservation(json: any, feeRate: number) {
  const sum = (rows: any[] = []) => rows.reduce((total, row) => total + Number(row.amount || 0), 0);
  const snapCosBooked = (leg: string) =>
    (json.deliveryOrders || []).some((order: any) => order.leg === leg && !CANCELLED_DELIVERY.has(String(order.status)));
  return shopShare({
    totalPrice: json.total_price,
    outboundFee: json.fulfillment?.outbound_fee,
    returnFee: json.fulfillment?.return_fee,
    snapCosCourier: { outbound: snapCosBooked("OUTBOUND"), back: snapCosBooked("RETURN") },
    extras: sum((json.adjustments || []).filter((row: any) => row.status === "PAID")),
    rentalRefund: sum((json.refunds || []).filter((row: any) => row.purpose === "RENTAL")),
    depositAward: (json.disputes || []).reduce(
      (total: number, row: any) => total + Number(row.deposit_to_shop || 0),
      0
    ),
    feeRate
  });
}

export class PayoutService {
  async syncEligibleEntries(actorId?: number) {
    const feeRate = await platformSettingsService.getFeeRate();
    const recorded = await VendorEarningEntry.findAll({ attributes: ["reservation_id"], raw: true });
    const reservations = await Reservation.findAll({
      where: {
        status: { [Op.in]: [...ELIGIBLE_STATUSES] },
        id: { [Op.notIn]: recorded.map((entry) => Number(entry.reservation_id)) }
      },
      include: [
        { model: ReservationItem, as: "items", include: [Costume] },
        { association: "adjustments" },
        { association: "fulfillment" },
        { association: "refunds" },
        { association: "disputes", attributes: ["deposit_to_shop"] },
        { association: "deliveryOrders", attributes: ["leg", "status"] }
      ]
    });

    let created = 0;
    for (const reservation of reservations) {
      const json = reservation.toJSON() as any;
      const vendorIds = [
        ...new Set<number>(
          (json.items || []).map((item: any) => Number(item.Costume?.owner_id)).filter((id: number) => id > 0)
        )
      ];
      if (vendorIds.length !== 1) continue;

      const share = shareForReservation(json, feeRate);
      await VendorEarningEntry.create({
        vendor_id: vendorIds[0],
        reservation_id: reservation.id,
        rental_amount: share.rental,
        extras_amount: share.extras,
        courier_amount: share.courier,
        platform_courier_amount: share.platformCourier,
        deposit_award: share.depositAward,
        gross_amount: share.gross,
        fee_rate: feeRate,
        fee_amount: share.fee,
        net_amount: share.net,
        // Only money SnapCos collected can be paid out.
        status: json.checkout_method === "PAYMONGO" ? "AVAILABLE" : "DIRECT"
      });
      created += 1;
    }

    if (actorId && created > 0) {
      await adminAuditService.record({
        actorId,
        action: "payout.sync_entries",
        entityType: "vendor_earning_entry",
        entityId: 0,
        after: { created },
        metadata: { fee_rate: feeRate }
      });
    }

    return { created, fee_rate: feeRate };
  }

  async listVendorBalances(query: { q?: string; owed?: boolean; page?: number; pageSize?: number } = {}) {
    await this.syncEligibleEntries();

    const vendorWhere: WhereOptions = { vendor_status: "APPROVED" };
    if (query.owed) {
      const owed = await VendorEarningEntry.findAll({ where: { status: "AVAILABLE" }, attributes: ["vendor_id"] });
      Object.assign(vendorWhere, { id: { [Op.in]: [...new Set(owed.map((entry) => entry.vendor_id))] } });
    }
    if (query.q) {
      Object.assign(vendorWhere, {
        [Op.or]: [
          { name: { [Op.like]: `%${query.q}%` } },
          { email: { [Op.like]: `%${query.q}%` } },
          { "$VendorProfile.business_name$": { [Op.like]: `%${query.q}%` } }
        ]
      });
    }

    const { offset, limit, page, pageSize } = getPagination(query.page, query.pageSize);
    const { rows, count } = await User.findAndCountAll({
      where: vendorWhere,
      subQuery: false,
      include: [{ model: VendorProfile, attributes: ["business_name"], required: false }],
      offset,
      limit,
      order: [["id", "ASC"]]
    });

    const vendorIds = rows.map((u) => u.id);
    const entries = vendorIds.length
      ? await VendorEarningEntry.findAll({
          where: { vendor_id: { [Op.in]: vendorIds } },
          attributes: ["vendor_id", "status", "net_amount", "gross_amount", "fee_amount"]
        })
      : [];

    const byVendor = sumEarningBuckets(vendorIds, entries);

    const data = rows.map((user) => {
      const json = user.toJSON() as any;
      const bal = byVendor.get(Number(user.id)) ?? {
        available: 0,
        held: 0,
        pending_payout: 0,
        paid: 0,
        gross: 0
      };
      return {
        vendor_id: user.id,
        name: json.name,
        email: json.email,
        business_name: json.VendorProfile?.business_name ?? null,
        available_balance: money(bal.available),
        held_balance: money(bal.held),
        pending_payout_balance: money(bal.pending_payout),
        paid_total: money(bal.paid),
        gross_total: money(bal.gross)
      };
    });

    return { data, page, pageSize, total: count };
  }

  async listPayouts(query: { vendorId?: number; status?: string; page?: number; pageSize?: number } = {}) {
    const where: WhereOptions = {};
    if (query.vendorId) Object.assign(where, { vendor_id: query.vendorId });
    if (query.status && query.status !== "ALL") Object.assign(where, { status: query.status });

    const { offset, limit, page, pageSize } = getPagination(query.page, query.pageSize);
    const { rows, count } = await VendorPayout.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "vendor",
          attributes: ["id", "name", "email"],
          include: [{ model: VendorProfile, attributes: ["business_name"], required: false }],
          required: false
        },
        {
          model: VendorEarningEntry,
          as: "entries",
          required: false
        }
      ],
      offset,
      limit,
      order: [["created_at", "DESC"]],
      distinct: true
    });

    return { data: rows.map((r) => r.toJSON()), page, pageSize, total: count };
  }

  async getVendorDetail(vendorId: number) {
    const user = await User.findByPk(vendorId, {
      attributes: ["id", "name", "email", "vendor_status"],
      include: [{ model: VendorProfile, attributes: ["id", "business_name"], required: false }]
    });
    if (!user || user.vendor_status === "NONE") throw new Error("Vendor not found");

    const [entries, payouts, paymentMethods] = await Promise.all([
      VendorEarningEntry.findAll({
        where: { vendor_id: vendorId },
        include: [
          {
            model: Reservation,
            as: "reservation",
            attributes: ["id", "status", "total_price", "start_date", "end_date"]
          }
        ],
        order: [["created_at", "DESC"]]
      }),
      VendorPayout.findAll({
        where: { vendor_id: vendorId },
        order: [["created_at", "DESC"]]
      }),
      VendorPaymentMethod.findAll({
        where: { user_id: vendorId, is_active: true },
        order: [
          ["sort_order", "ASC"],
          ["id", "ASC"]
        ]
      })
    ]);

    const balances = {
      available: 0,
      held: 0,
      pending_payout: 0,
      paid: 0
    };
    for (const entry of entries) {
      const net = Number(entry.net_amount);
      if (entry.status === "AVAILABLE") balances.available += net;
      else if (entry.status === "HELD") balances.held += net;
      else if (entry.status === "INCLUDED_IN_PAYOUT") balances.pending_payout += net;
      else if (entry.status === "PAID") balances.paid += net;
    }

    return {
      vendor: user.toJSON(),
      balances: {
        available_balance: money(balances.available),
        held_balance: money(balances.held),
        pending_payout_balance: money(balances.pending_payout),
        paid_total: money(balances.paid)
      },
      entries: entries.map((e) => e.toJSON()),
      payouts: payouts.map((p) => p.toJSON()),
      payment_methods: paymentMethods.map((m) => m.toJSON())
    };
  }

  /** The shop's own view: what each finished rental earned, without the renter's private details. */
  async getEarningsForShop(vendorId: number) {
    await this.syncEligibleEntries();
    const entries = await VendorEarningEntry.findAll({
      where: { vendor_id: vendorId },
      include: [
        {
          model: Reservation,
          as: "reservation",
          attributes: ["id", "start_date", "end_date", "checkout_method", "deposit_status"],
          include: [
            { model: User, attributes: ["id", "name"] },
            {
              model: ReservationItem,
              as: "items",
              attributes: ["id"],
              include: [{ model: Costume, attributes: ["id", "name"], include: [CostumeImage] }]
            },
            { association: "fulfillment", attributes: ["vendor_return_received_at"] }
          ]
        }
      ],
      order: [["created_at", "DESC"]]
    });
    const payouts = await VendorPayout.findAll({
      where: { vendor_id: vendorId },
      attributes: ["id", "amount", "status", "paid_at", "created_at"],
      order: [["created_at", "DESC"]]
    });
    const total = (statuses: VendorEarningEntryStatus[], field: "net_amount" | "fee_amount" = "net_amount") =>
      money(
        entries.filter((entry) => statuses.includes(entry.status)).reduce((sum, entry) => sum + Number(entry[field]), 0)
      );

    return {
      fee_rate: await platformSettingsService.getFeeRate(),
      balances: {
        ready: total(["AVAILABLE"]),
        on_the_way: total(["INCLUDED_IN_PAYOUT"]),
        held: total(["HELD", "PENDING"]),
        paid: total(["PAID"]),
        paid_directly: total(["DIRECT"]),
        fee_owed: total(["DIRECT"], "fee_amount")
      },
      entries: entries.map((entry) => {
        const { reservation, ...rest } = entry.toJSON() as any;
        const costume = reservation?.items?.[0]?.Costume;
        return {
          ...rest,
          costume: costume ? { id: costume.id, name: costume.name, images: costume.CostumeImages ?? [] } : null,
          renter_name: reservation?.User?.name ?? null,
          returned_at: reservation?.fulfillment?.vendor_return_received_at ?? null,
          start_date: reservation?.start_date ?? null,
          end_date: reservation?.end_date ?? null,
          checkout_method: reservation?.checkout_method ?? null
        };
      }),
      payouts: payouts.map((payout) => payout.toJSON())
    };
  }

  async createPayout(
    input: { vendor_id: number; payment_method_id?: number; notes?: string; entry_ids?: number[] },
    actorId: number
  ) {
    await this.syncEligibleEntries(actorId);

    return sequelize.transaction(async (transaction) => {
      const vendor = await User.findByPk(input.vendor_id, { transaction });
      if (!vendor || vendor.vendor_status !== "APPROVED") {
        throw new Error("Approved vendor required");
      }

      const entryWhere: WhereOptions = {
        vendor_id: input.vendor_id,
        status: "AVAILABLE"
      };
      if (input.entry_ids?.length) {
        Object.assign(entryWhere, { id: { [Op.in]: input.entry_ids } });
      }

      const available = await VendorEarningEntry.findAll({
        where: entryWhere,
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      const disputed = await Dispute.findAll({
        where: {
          reservation_id: { [Op.in]: available.map((entry) => entry.reservation_id) },
          status: { [Op.in]: ["OPEN", "IN_REVIEW"] }
        },
        attributes: ["reservation_id"],
        transaction
      });
      const disputedIds = new Set(disputed.map((dispute) => Number(dispute.reservation_id)));
      const entries = available.filter((entry) => !disputedIds.has(Number(entry.reservation_id)));
      if (entries.length === 0) {
        throw new Error("No available earning entries for payout");
      }

      let paymentMethod: VendorPaymentMethod | null = null;
      if (input.payment_method_id) {
        paymentMethod = await VendorPaymentMethod.findOne({
          where: { id: input.payment_method_id, user_id: input.vendor_id, is_active: true },
          transaction
        });
        if (!paymentMethod) throw new Error("Payment method not found");
      } else {
        paymentMethod = await VendorPaymentMethod.findOne({
          where: { user_id: input.vendor_id, is_active: true },
          order: [
            ["sort_order", "ASC"],
            ["id", "ASC"]
          ],
          transaction
        });
      }

      const snapshot: VendorPayoutPaymentMethodSnapshot | null = paymentMethod
        ? {
            id: paymentMethod.id,
            method_type: paymentMethod.method_type,
            label: paymentMethod.label,
            account_name: paymentMethod.account_name,
            account_number: paymentMethod.account_number,
            bank_name: paymentMethod.bank_name,
            qr_image_url: paymentMethod.qr_image_url,
            instructions: paymentMethod.instructions
          }
        : null;

      const amount = money(entries.reduce((sum, e) => sum + Number(e.net_amount), 0));
      const payout = await VendorPayout.create(
        {
          vendor_id: input.vendor_id,
          amount,
          currency: "PHP",
          status: "PENDING",
          payment_method_snapshot: snapshot,
          notes: input.notes?.trim() || null,
          created_by: actorId
        },
        { transaction }
      );

      for (const entry of entries) {
        entry.status = "INCLUDED_IN_PAYOUT";
        entry.payout_id = payout.id;
        entry.updated_at = new Date();
        await entry.save({ transaction });
      }

      await adminAuditService.record({
        actorId,
        action: "payout.create",
        entityType: "vendor_payout",
        entityId: payout.id,
        after: {
          vendor_id: payout.vendor_id,
          amount: payout.amount,
          status: payout.status,
          entry_ids: entries.map((e) => e.id),
          payment_method_snapshot: snapshot
        },
        reason: input.notes
      });

      return payout.toJSON();
    });
  }

  async markPayoutPaid(payoutId: number, actorId: number, notes?: string) {
    return sequelize.transaction(async (transaction) => {
      const payout = await VendorPayout.findByPk(payoutId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!payout) throw new Error("Payout not found");
      if (payout.status !== "PENDING") throw new Error("Only pending payouts can be marked paid");

      const before = { status: payout.status, paid_at: payout.paid_at };
      payout.status = "PAID";
      payout.paid_at = new Date();
      if (notes?.trim()) payout.notes = notes.trim();
      payout.updated_at = new Date();
      await payout.save({ transaction });

      await VendorEarningEntry.update(
        { status: "PAID", updated_at: new Date() },
        { where: { payout_id: payout.id }, transaction }
      );

      await adminAuditService.record({
        actorId,
        action: "payout.mark_paid",
        entityType: "vendor_payout",
        entityId: payout.id,
        before,
        after: { status: payout.status, paid_at: payout.paid_at },
        reason: notes
      });

      return payout.toJSON();
    });
  }

  async markPayoutFailed(payoutId: number, actorId: number, failureReason?: string) {
    return sequelize.transaction(async (transaction) => {
      const payout = await VendorPayout.findByPk(payoutId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!payout) throw new Error("Payout not found");
      if (payout.status !== "PENDING") throw new Error("Only pending payouts can be marked failed");

      const before = { status: payout.status, failure_reason: payout.failure_reason };
      payout.status = "FAILED";
      payout.failure_reason = failureReason?.trim() || null;
      payout.updated_at = new Date();
      await payout.save({ transaction });

      await VendorEarningEntry.update(
        { status: "AVAILABLE", payout_id: null, updated_at: new Date() },
        { where: { payout_id: payout.id }, transaction }
      );

      await adminAuditService.record({
        actorId,
        action: "payout.mark_failed",
        entityType: "vendor_payout",
        entityId: payout.id,
        before,
        after: { status: payout.status, failure_reason: payout.failure_reason },
        reason: failureReason
      });

      return payout.toJSON();
    });
  }

  async setEntryHold(entryId: number, hold: boolean, actorId: number, reason?: string) {
    const entry = await VendorEarningEntry.findByPk(entryId);
    if (!entry) throw new Error("Earning entry not found");

    const before = { status: entry.status };
    if (hold) {
      if (!HOLDABLE.includes(entry.status)) {
        throw new Error("Only available/pending entries can be held");
      }
      entry.status = "HELD";
    } else {
      if (entry.status !== "HELD") throw new Error("Entry is not held");
      entry.status = "AVAILABLE";
    }
    entry.updated_at = new Date();
    await entry.save();

    await adminAuditService.record({
      actorId,
      action: hold ? "payout.entry_hold" : "payout.entry_release",
      entityType: "vendor_earning_entry",
      entityId: entry.id,
      before,
      after: { status: entry.status },
      reason
    });

    return entry.toJSON();
  }

  async countShopsToPay() {
    return VendorEarningEntry.count({ where: { status: "AVAILABLE" }, distinct: true, col: "vendor_id" });
  }

  async countPendingPayouts() {
    return VendorPayout.count({ where: { status: "PENDING" } });
  }
}

export const payoutService = new PayoutService();
