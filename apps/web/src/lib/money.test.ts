import { describe, expect, it } from "vitest";
import { formatPeso } from "./money";

describe("formatPeso", () => {
  it("uses the peso sign for whole and fractional amounts", () => {
    expect(formatPeso(20)).toBe("₱20");
    expect(formatPeso(136.8)).toBe("₱136.80");
    expect(formatPeso("0")).toBe("₱0");
  });

  it("treats missing values as zero", () => {
    expect(formatPeso(null)).toBe("₱0");
    expect(formatPeso(undefined)).toBe("₱0");
    expect(formatPeso("nope")).toBe("₱0");
  });
});
