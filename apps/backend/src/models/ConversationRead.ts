import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export interface ConversationReadAttributes {
  conversation_id: number;
  user_id: number;
  last_read_message_id: number | null;
}

export interface ConversationReadCreationAttributes
  extends Optional<ConversationReadAttributes, "last_read_message_id"> {}

export class ConversationRead
  extends Model<ConversationReadAttributes, ConversationReadCreationAttributes>
  implements ConversationReadAttributes
{
  public conversation_id!: number;
  public user_id!: number;
  public last_read_message_id!: number | null;
}

ConversationRead.init(
  {
    conversation_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    user_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    last_read_message_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true }
  },
  { sequelize, tableName: "conversation_reads", timestamps: false }
);
