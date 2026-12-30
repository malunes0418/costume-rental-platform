import { describe, expect, it } from "vitest";
import { sortSizes } from "./sizeOrder";

describe("sortSizes", () => {
  it("runs small to large, then everything else", () => {
    expect(sortSizes(new Set(["XL", "One size", "M", "120 cm", "S", "90 cm", "L"]))).toEqual([
      "S", "M", "L", "XL", "90 cm", "120 cm", "One size"
    ]);
  });
});
