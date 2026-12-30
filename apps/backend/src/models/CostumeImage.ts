import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/db";

export const COSTUME_IMAGE_SLOTS = ["FRONT", "BACK", "CLOSE_UP", "EVERYTHING"] as const;
export type CostumeImageSlot = (typeof COSTUME_IMAGE_SLOTS)[number];

export interface CostumeImageAttributes {
  id: number;
  costume_id: number;
  image_url: string;
  is_primary: boolean;
  width: number | null;
  height: number | null;
  slot: CostumeImageSlot | null;
}

export interface CostumeImageCreationAttributes extends Optional<CostumeImageAttributes, "id" | "is_primary" | "width" | "height" | "slot"> {}

export class CostumeImage extends Model<CostumeImageAttributes, CostumeImageCreationAttributes> implements CostumeImageAttributes {
  public id!: number;
  public costume_id!: number;
  public image_url!: string;
  public is_primary!: boolean;
  public width!: number | null;
  public height!: number | null;
  public slot!: CostumeImageSlot | null;
}

CostumeImage.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    costume_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    image_url: { type: DataTypes.TEXT("long"), allowNull: false },
    is_primary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    width: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    height: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    slot: { type: DataTypes.ENUM(...COSTUME_IMAGE_SLOTS), allowNull: true }
  },
  {
    sequelize,
    tableName: "costume_images",
    timestamps: false
  }
);
