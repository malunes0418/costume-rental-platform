import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";
import type { PaymentPurpose } from "../domain/fulfillment";

export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";
export type PaymentProvider = "MANUAL" | "PAYMONGO";

export interface PaymentAttributes {
  id: number;
  reservation_ids: number[];
  user_id: number;
  amount: number;
  status: PaymentStatus;
  payment_purpose: PaymentPurpose;
  reservation_adjustment_id?: number | null;
  proof_url?: string | null;
  notes?: string | null;
  provider: PaymentProvider;
  request_reference?: string | null;
  paymongo_checkout_session_id?: string | null;
  checkout_url?: string | null;
  paymongo_payment_id?: string | null;
  provider_status?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface PaymentCreationAttributes extends Optional<PaymentAttributes, "id" | "status" | "provider"> {}

export class Payment extends Model<PaymentAttributes, PaymentCreationAttributes> implements PaymentAttributes {
  public id!: number;
  public reservation_ids!: number[];
  public user_id!: number;
  public amount!: number;
  public status!: PaymentStatus;
  public payment_purpose!: PaymentPurpose;
  public reservation_adjustment_id!: number | null;
  public proof_url!: string | null;
  public notes!: string | null;
  public provider!: PaymentProvider;
  public request_reference!: string | null;
  public paymongo_checkout_session_id!: string | null;
  public checkout_url!: string | null;
  public paymongo_payment_id!: string | null;
  public provider_status!: string | null;
  public created_at!: Date;
  public updated_at!: Date;
}

Payment.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    reservation_ids: { type: DataTypes.JSON, allowNull: false },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    status: { type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"), allowNull: false, defaultValue: "PENDING" },
    payment_purpose: {
      type: DataTypes.ENUM("INITIAL_RESERVATION", "RESERVATION_ADJUSTMENT"),
      allowNull: false,
      defaultValue: "INITIAL_RESERVATION"
    },
    reservation_adjustment_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    proof_url: { type: DataTypes.STRING(500), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    provider: { type: DataTypes.ENUM("MANUAL", "PAYMONGO"), allowNull: false, defaultValue: "MANUAL" },
    request_reference: { type: DataTypes.STRING(36), allowNull: true, unique: true },
    paymongo_checkout_session_id: { type: DataTypes.STRING(64), allowNull: true },
    checkout_url: { type: DataTypes.STRING(2083), allowNull: true },
    paymongo_payment_id: { type: DataTypes.STRING(64), allowNull: true },
    provider_status: { type: DataTypes.STRING(40), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "payments",
    timestamps: false
  }
);
