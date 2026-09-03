import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export interface ConversationAttributes {
  id: number;
  renter_user_id: number;
  vendor_user_id: number;
  costume_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface ConversationCreationAttributes
  extends Optional<ConversationAttributes, "id" | "costume_id"> {}

export class Conversation
  extends Model<ConversationAttributes, ConversationCreationAttributes>
  implements ConversationAttributes
{
  public id!: number;
  public renter_user_id!: number;
  public vendor_user_id!: number;
  public costume_id!: number | null;
  public created_at!: Date;
  public updated_at!: Date;
}

Conversation.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    renter_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    vendor_user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    costume_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, defaultValue: null },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  { sequelize, tableName: "conversations", timestamps: false }
);
