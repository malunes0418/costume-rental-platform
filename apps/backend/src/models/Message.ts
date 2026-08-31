import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export interface MessageAttributes {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  costume_id?: number | null;
  reservation_id?: number | null;
  created_at?: Date;
}

export interface MessageCreationAttributes
  extends Optional<MessageAttributes, "id" | "conversation_id"> {}

export class Message extends Model<MessageAttributes, MessageCreationAttributes> implements MessageAttributes {
  public id!: number;
  public conversation_id!: number;
  public sender_id!: number;
  public content!: string;
  public costume_id!: number | null;
  public reservation_id!: number | null;
  public created_at!: Date;
}

Message.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    conversation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    sender_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    costume_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    reservation_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    sequelize,
    tableName: "messages",
    timestamps: false
  }
);
