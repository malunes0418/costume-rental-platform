import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch, ApiError, isTemporary } from "./api";

const answer = (status: number, body: unknown, type = "application/json") =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": type } }))
  );

const failure = async () => apiFetch("/api/anything").then(() => null, (error: unknown) => error as ApiError);

describe("apiFetch", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("explains a dropped connection instead of passing on the browser's words", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    const error = await failure();
    expect(error).toBeInstanceOf(ApiError);
    expect(error?.status).toBe(0);
    expect(error?.message).toContain("Check your connection");
    expect(isTemporary(error)).toBe(true);
  });

  it("lets a cancelled request stay cancelled", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("Stopped", "AbortError"))));
    expect(await failure()).toBeInstanceOf(DOMException);
  });

  it("keeps the server's own words when they help", async () => {
    answer(400, { message: "Those dates are taken" });
    expect((await failure())?.message).toBe("Those dates are taken");
    answer(401, { message: "Invalid credentials" });
    expect((await failure())?.message).toBe("Invalid credentials");
  });

  it("says something useful when the server doesn't", async () => {
    answer(502, "<h1>Bad gateway</h1>", "text/html");
    expect((await failure())?.message).toContain("on our side");
    answer(401, { message: "Unauthorized" });
    expect((await failure())?.message).toContain("logged out");
    answer(429, "Too many requests", "text/plain");
    expect((await failure())?.message).toContain("Wait a minute");
  });

  it("doesn't call a refusal temporary", async () => {
    answer(404, { message: "Profile not found" });
    expect(isTemporary(await failure())).toBe(false);
  });
});
