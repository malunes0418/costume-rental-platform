import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export type VendorEarningEntryStatus =
  | "PENDING"
  | "AVAILABLE"
  | "HELD"
  | "INCLUDED_IN_PAYOUT"
  | "PAID"
  | "VOID"
  /** A receipt booking: the shop was paid by the renter, so SnapCos never pays it out. */
  | "DIRECT";

export interface VendorEarningEntryAttributes {
  id: number;
  vendor_id: number;
  reservation_id: number;
  /** The rental after any dispute refund. */
  rental_amount: number;
  extras_amount: number;
  /** Courier money that belongs to the shop. */
  courier_amount: number;
  /** Courier money for legs SnapCos paid Lalamove for. */
  platform_courier_amount: number;
  deposit_award: number;
  gross_amount: number;
  fee_rate: number;
  fee_amount: number;
  net_amount: number;
  status: VendorEarningEntryStatus;
  payout_id?: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface VendorEarningEntryCreationAttributes
  extends Optional<
    VendorEarningEntryAttributes,
    "id" | "status" | "rental_amount" | "extras_amount" | "courier_amount" | "platform_courier_amount" | "deposit_award" | "payout_id" | "created_at" | "updated_at"
  > {}

export class VendorEarningEntry
  extends Model<VendorEarningEntryAttributes, VendorEarningEntryCreationAttributes>
  implements VendorEarningEntryAttributes
{
  public id!: number;
  public vendor_id!: number;
  public reservation_id!: number;
  public rental_amount!: number;
  public extras_amount!: number;
  public courier_amount!: number;
  public platform_courier_amount!: number;
  public deposit_award!: number;
  public gross_amount!: number;
  public fee_rate!: number;
  public fee_amount!: number;
  public net_amount!: number;
  public status!: VendorEarningEntryStatus;
  public payout_id!: number | null;
  public created_at!: Date;
  public updated_at!: Date;
}

VendorEarningEntry.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    vendor_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    reservation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    rental_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    extras_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    courier_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    platform_courier_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    deposit_award: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    gross_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    fee_rate: { type: DataTypes.DECIMAL(6, 4), allowNull: false },
    fee_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    net_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM("PENDING", "AVAILABLE", "HELD", "INCLUDED_IN_PAYOUT", "PAID", "VOID", "DIRECT"),
      allowNull: false,
      defaultValue: "AVAILABLE"
    },
    payout_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "vendor_earning_entries",
    timestamps: false
  }
);
