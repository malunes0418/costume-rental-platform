import { describe, expect, it } from "vitest";
import { Op } from "sequelize";
import { buildCostumeListWhere, escapeLike } from "./costumeListWhere";

describe("escapeLike", () => {
  it("escapes percent, underscore, and backslash as literals", () => {
    expect(escapeLike("100%_off\\x")).toBe("100\\%\\_off\\\\x");
  });
});

describe("buildCostumeListWhere", () => {
  it("always restricts to active ACTIVE listings", () => {
    const where = buildCostumeListWhere({});
    expect(where).toMatchObject({ is_active: true, status: "ACTIVE" });
    expect(where[Op.or]).toBeUndefined();
  });

  it("ORs q across name, theme, and category with escaped LIKE", () => {
    const where = buildCostumeListWhere({ q: "elsa" });
    expect(where[Op.or]).toEqual([
      { name: { [Op.like]: "%elsa%" } },
      { theme: { [Op.like]: "%elsa%" } },
      { category: { [Op.like]: "%elsa%" } }
    ]);
  });

  it("trims q and skips the OR clause when blank", () => {
    const where = buildCostumeListWhere({ q: "   " });
    expect(where[Op.or]).toBeUndefined();
  });

  it("escapes LIKE wildcards inside q", () => {
    const where = buildCostumeListWhere({ q: "a%b" });
    expect(where[Op.or]).toEqual([
      { name: { [Op.like]: "%a\\%b%" } },
      { theme: { [Op.like]: "%a\\%b%" } },
      { category: { [Op.like]: "%a\\%b%" } }
    ]);
  });
});
