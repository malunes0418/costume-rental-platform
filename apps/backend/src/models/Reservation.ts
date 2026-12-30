import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";
import {
  type ReservationStatus,
  type ReservationVendorStatus
} from "../domain/reservationLifecycle";
import {
  CHECKOUT_METHODS,
  DEPOSIT_STATUSES,
  type CheckoutMethod,
  type DepositStatus
} from "../domain/bookingMoney";
import type { ReservationFulfillmentAttributes } from "./ReservationFulfillment";

export interface ReservationAttributes {
  id: number;
  user_id: number;
  status: ReservationStatus;
  vendor_status: ReservationVendorStatus;
  /** Rental and courier. The refundable deposit is kept apart in `deposit_amount`. */
  total_price: number;
  deposit_amount: number;
  deposit_status: DepositStatus;
  /** Copied from the shop at checkout, so later settings changes never affect this booking. */
  checkout_method: CheckoutMethod | null;
  currency: string;
  start_date: string | null;
  end_date: string | null;
  created_at?: Date;
  updated_at?: Date;
  fulfillment?: ReservationFulfillmentAttributes | null;
}

export interface ReservationCreationAttributes
  extends Optional<ReservationAttributes, "id" | "status" | "vendor_status" | "total_price" | "deposit_amount" | "deposit_status" | "checkout_method" | "currency"> {}

export class Reservation extends Model<ReservationAttributes, ReservationCreationAttributes> implements ReservationAttributes {
  public id!: number;
  public user_id!: number;
  public status!: ReservationStatus;
  public vendor_status!: ReservationVendorStatus;
  public total_price!: number;
  public deposit_amount!: number;
  public deposit_status!: DepositStatus;
  public checkout_method!: CheckoutMethod | null;
  public currency!: string;
  public start_date!: string;
  public end_date!: string;
  public created_at!: Date;
  public updated_at!: Date;
}

Reservation.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        "CART",
        "PENDING_PAYMENT",
        "PENDING_VENDOR_REVIEW",
        "AWAITING_SURCHARGE_PAYMENT",
        "CONFIRMED",
        "DELIVERY_SCHEDULED",
        "WITH_RENTER",
        "RETURN_PENDING",
        "RETURNED",
        "COMPLETED",
        "CANCELLED",
        "REJECTED_BY_VENDOR"
      ),
      allowNull: false,
      defaultValue: "CART"
    },
    vendor_status: {
      type: DataTypes.ENUM("NOT_REQUIRED", "PENDING_VENDOR_REVIEW", "APPROVED_BY_VENDOR", "REJECTED_BY_VENDOR"),
      allowNull: false,
      defaultValue: "NOT_REQUIRED"
    },
    total_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    deposit_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    deposit_status: { type: DataTypes.ENUM(...DEPOSIT_STATUSES), allowNull: false, defaultValue: "NONE" },
    checkout_method: { type: DataTypes.ENUM(...CHECKOUT_METHODS), allowNull: true },
    currency: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "PHP" },
    start_date: { type: DataTypes.DATEONLY, allowNull: true },
    end_date: { type: DataTypes.DATEONLY, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "reservations",
    timestamps: false
  }
);
