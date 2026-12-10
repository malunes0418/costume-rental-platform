import { describe, expect, it } from "vitest";
import { isAuthSessionRead } from "./rateLimitMiddleware";

describe("isAuthSessionRead", () => {
  it("skips the session read that every page makes", () => {
    expect(isAuthSessionRead({ method: "GET", path: "/me", originalUrl: "/api/auth/me" })).toBe(true);
    expect(
      isAuthSessionRead({ method: "GET", path: "/api/auth/me", originalUrl: "/api/auth/me" })
    ).toBe(true);
  });

  it("still counts login and other auth writes", () => {
    expect(isAuthSessionRead({ method: "POST", path: "/login", originalUrl: "/api/auth/login" })).toBe(
      false
    );
    expect(isAuthSessionRead({ method: "POST", path: "/me", originalUrl: "/api/auth/me" })).toBe(false);
    expect(isAuthSessionRead({ method: "GET", path: "/google", originalUrl: "/api/auth/google" })).toBe(
      false
    );
  });
});
