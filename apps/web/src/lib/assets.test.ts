import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveApiAsset } from "./assets";

describe("resolveApiAsset", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test"));
  afterEach(() => vi.unstubAllEnvs());

  it("sends image links to the API instead of reading them as base64", () => {
    expect(resolveApiAsset("/api/costumes/images/40/photo")).toBe("http://api.test/api/costumes/images/40/photo");
    expect(resolveApiAsset("/uploads/look.png")).toBe("http://api.test/uploads/look.png");
  });

  it("still wraps bare base64, which starts with a slash for JPEG", () => {
    const jpeg = `/9j/${"A".repeat(60)}`;
    expect(resolveApiAsset(jpeg)).toBe(`data:image/jpeg;base64,${jpeg}`);
  });

  it("leaves full addresses and data URLs alone", () => {
    expect(resolveApiAsset("https://cdn.test/a.jpg")).toBe("https://cdn.test/a.jpg");
    expect(resolveApiAsset("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });
});
