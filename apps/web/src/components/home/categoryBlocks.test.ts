import { describe, expect, it } from "vitest";
import { blockSpans, pickCategoryFigures } from "./CategoryBlocks";

const costume = (id: number, category: string | null) => ({ id, name: `Costume ${id}`, category, cutout_url: `/c/${id}` });

describe("pickCategoryFigures", () => {
  it("prefers costumes the hero is not showing, and falls back to the hero's", () => {
    const picked = pickCategoryFigures([costume(1, "Sci-Fi"), costume(2, "Superheroes"), costume(3, "Superheroes")], 2);
    expect(picked.get("Superheroes")?.id).toBe(3);
    expect(picked.get("Sci-Fi")?.id).toBe(1);
  });
});

describe("blockSpans", () => {
  it("fills every row of the twelve columns", () => {
    for (let count = 1; count <= 8; count += 1) {
      const spans = blockSpans(count).map((name) => Number(name.replace("lg:col-span-", "")));
      expect(spans).toHaveLength(count);
      expect(spans.reduce((sum, span) => sum + span, 0) % 12).toBe(0);
    }
  });
});
