import { describe, expect, it, vi } from "vitest";

vi.mock("../config/env", () => ({
  env: { frontendBaseUrl: "http://localhost:3000" }
}));

vi.mock("../helpers/JwtHelper", () => ({
  JwtHelper: { verifyToken: vi.fn() }
}));

import { parseSocketToken } from "./conversationSocket";

describe("parseSocketToken", () => {
  it("reads crp.token from a cookie header", () => {
    expect(parseSocketToken("crp.token=abc")).toBe("abc");
  });

  it("decodes percent-encoded cookie values", () => {
    expect(parseSocketToken("crp.token=a%3Ab")).toBe("a:b");
  });

  it("returns null when the cookie is missing", () => {
    expect(parseSocketToken(undefined)).toBeNull();
    expect(parseSocketToken("other=1")).toBeNull();
  });

  it("prefers authToken when provided", () => {
    expect(parseSocketToken("crp.token=abc", "xyz")).toBe("xyz");
    expect(parseSocketToken(undefined, "  bearer-token  ")).toBe("bearer-token");
  });
});
