import { Op, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildCostumeListWhere(query: CostumeListQuery): WhereOptions {
  const where: WhereOptions = { is_active: true, status: "ACTIVE" };
  const q = query.q?.trim();
  if (!q) return where;
  const pattern = `%${escapeLike(q)}%`;
  Object.assign(where, {
    [Op.or]: [
      { name: { [Op.like]: pattern } },
      { theme: { [Op.like]: pattern } },
      { category: { [Op.like]: pattern } }
    ]
  });
  return where;
}
