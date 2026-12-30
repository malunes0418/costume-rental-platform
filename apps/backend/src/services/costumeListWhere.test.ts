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

  it("ANDs exact category with the q OR clause", () => {
    const where = buildCostumeListWhere({ q: "elsa", category: "Anime & Gaming" });
    expect(where).toMatchObject({ category: "Anime & Gaming" });
    expect(where[Op.or]).toHaveLength(3);
    expect(where[Op.and]).toBeUndefined();
  });

  it("combines q OR with Other-category OR via Op.and", () => {
    const where = buildCostumeListWhere({ q: "elsa", category: "Other" });
    const and = where[Op.and] as Record<symbol, unknown>[];
    expect(and).toHaveLength(2);
    expect(and[0][Op.or]).toHaveLength(3);
    expect(and[1][Op.or]).toHaveLength(3);
    expect(where[Op.or]).toBeUndefined();
    expect(where).not.toHaveProperty("category");
  });

  it("adds a price floor and ceiling without treating them as text columns", () => {
    const where = buildCostumeListWhere({ priceMin: 100, priceMax: 800 });
    const and = where[Op.and] as unknown[];
    expect(and).toHaveLength(2);
    expect(where).not.toHaveProperty("priceMin");
  });

  it("applies size, gender, theme, and ownerId as equality filters", () => {
    const where = buildCostumeListWhere({
      size: "M",
      gender: "Unisex",
      theme: "Frozen",
      ownerId: 9
    });
    expect(where).toMatchObject({
      size: "M",
      gender: "Unisex",
      theme: "Frozen",
      owner_id: 9
    });
  });

  it.each([{ priceMin: 500 }, { wearDate: "2027-01-23" }])("keeps a single raw condition intact: %o", (query) => {
    const parts = (buildCostumeListWhere(query) as Record<symbol, unknown[]>)[Op.and];
    expect(parts).toHaveLength(1);
  });

  it("lists taken costumes too when asked", () => {
    expect(buildCostumeListWhere({ wearDate: "2027-01-23", includeBooked: true })).toEqual({
      is_active: true,
      status: "ACTIVE"
    });
  });
});
