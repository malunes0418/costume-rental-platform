import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

/**
 * BOOKING: everything paid for a cancelled booking. DEPOSIT: the deposit after a return.
 * RENTAL: part of the rental, decided in a dispute. UNUSED: money that arrived after the booking ended.
 */
export const REFUND_PURPOSES = ["BOOKING", "DEPOSIT", "RENTAL", "UNUSED"] as const;
export type RefundPurpose = (typeof REFUND_PURPOSES)[number];

/**
 * PENDING: saved, PayMongo hasn't answered yet. PROCESSING: PayMongo accepted it.
 * NEEDS_ACTION: a person must send it (the shop, or SnapCos when PayMongo refused).
 * SENT: the shop says it sent the money. SUCCEEDED: done.
 */
export const REFUND_STATUSES = ["PENDING", "PROCESSING", "NEEDS_ACTION", "SENT", "SUCCEEDED"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export type RefundMethod = "PAYMONGO" | "SHOP";

export const REFUND_REASONS = [
  "RENTER_CANCELLED",
  "SHOP_DECLINED",
  "ADMIN_CANCELLED",
  "RETURNED_OK",
  "DISPUTE_DECISION",
  "PAID_TOO_LATE"
] as const;
export type RefundReason = (typeof REFUND_REASONS)[number];

export interface RefundAttributes {
  id: number;
  payment_id: number;
  reservation_id: number;
  purpose: RefundPurpose;
  amount: number;
  method: RefundMethod;
  status: RefundStatus;
  reason: RefundReason;
  requested_by: number | null;
  provider_refund_id: string | null;
  attempted_at: Date | null;
  failure_reason: string | null;
  proof_url: string | null;
  note: string | null;
  sent_at: Date | null;
  settled_at: Date | null;
  settled_by: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface RefundCreationAttributes
  extends Optional<
    RefundAttributes,
    | "id"
    | "status"
    | "requested_by"
    | "provider_refund_id"
    | "attempted_at"
    | "failure_reason"
    | "proof_url"
    | "note"
    | "sent_at"
    | "settled_at"
    | "settled_by"
  > {}

export class Refund extends Model<RefundAttributes, RefundCreationAttributes> implements RefundAttributes {
  public id!: number;
  public payment_id!: number;
  public reservation_id!: number;
  public purpose!: RefundPurpose;
  public amount!: number;
  public method!: RefundMethod;
  public status!: RefundStatus;
  public reason!: RefundReason;
  public requested_by!: number | null;
  public provider_refund_id!: string | null;
  public attempted_at!: Date | null;
  public failure_reason!: string | null;
  public proof_url!: string | null;
  public note!: string | null;
  public sent_at!: Date | null;
  public settled_at!: Date | null;
  public settled_by!: number | null;
  public created_at!: Date;
  public updated_at!: Date;
}

Refund.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    payment_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    reservation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    purpose: { type: DataTypes.ENUM(...REFUND_PURPOSES), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    method: { type: DataTypes.ENUM("PAYMONGO", "SHOP"), allowNull: false },
    status: { type: DataTypes.ENUM(...REFUND_STATUSES), allowNull: false, defaultValue: "PENDING" },
    reason: { type: DataTypes.STRING(40), allowNull: false },
    requested_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    provider_refund_id: { type: DataTypes.STRING(64), allowNull: true, unique: true },
    attempted_at: { type: DataTypes.DATE, allowNull: true },
    failure_reason: { type: DataTypes.STRING(500), allowNull: true },
    proof_url: { type: DataTypes.STRING(500), allowNull: true },
    note: { type: DataTypes.STRING(500), allowNull: true },
    sent_at: { type: DataTypes.DATE, allowNull: true },
    settled_at: { type: DataTypes.DATE, allowNull: true },
    settled_by: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "refunds",
    timestamps: false
  }
);
