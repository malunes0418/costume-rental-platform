import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export type SubscriptionCheckoutStatus = "PENDING" | "PAID" | "FAILED";

export interface SubscriptionCheckoutAttributes {
  id: number;
  user_id: number;
  plan_code: string;
  amount: number;
  request_reference?: string | null;
  paymongo_checkout_session_id?: string | null;
  paymongo_payment_id?: string | null;
  checkout_url?: string | null;
  status: SubscriptionCheckoutStatus;
  provider_status?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface SubscriptionCheckoutCreationAttributes
  extends Optional<SubscriptionCheckoutAttributes, "id" | "status" | "created_at" | "updated_at"> {}

export class SubscriptionCheckout
  extends Model<SubscriptionCheckoutAttributes, SubscriptionCheckoutCreationAttributes>
  implements SubscriptionCheckoutAttributes
{
  public id!: number;
  public user_id!: number;
  public plan_code!: string;
  public amount!: number;
  public request_reference!: string | null;
  public paymongo_checkout_session_id!: string | null;
  public paymongo_payment_id!: string | null;
  public checkout_url!: string | null;
  public status!: SubscriptionCheckoutStatus;
  public provider_status!: string | null;
  public created_at!: Date;
  public updated_at!: Date;
}

SubscriptionCheckout.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    plan_code: { type: DataTypes.STRING(32), allowNull: false },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    request_reference: { type: DataTypes.STRING(40), allowNull: true, unique: true },
    paymongo_checkout_session_id: { type: DataTypes.STRING(64), allowNull: true },
    paymongo_payment_id: { type: DataTypes.STRING(64), allowNull: true },
    checkout_url: { type: DataTypes.STRING(2083), allowNull: true },
    status: { type: DataTypes.ENUM("PENDING", "PAID", "FAILED"), allowNull: false, defaultValue: "PENDING" },
    provider_status: { type: DataTypes.STRING(40), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "subscription_checkouts",
    timestamps: false
  }
);
