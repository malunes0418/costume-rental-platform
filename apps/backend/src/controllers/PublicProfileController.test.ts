import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";

const getRenter = vi.hoisted(() => vi.fn());

vi.mock("../services/PublicProfileService", () => ({
  PublicProfileService: class PublicProfileService {
    getRenter = (...args: unknown[]) => getRenter(...args);
    getVendor = vi.fn();
  }
}));

import { authMiddleware } from "../middleware/authMiddleware";
import { PublicProfileController } from "./PublicProfileController";

function mockRes() {
  const res = {
    status: vi.fn(),
    json: vi.fn()
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res as unknown as Response & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };
}

describe("GET /api/profiles/users/:userId HTTP gates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 from real authMiddleware when there is no token", async () => {
    const req = { cookies: {}, headers: {} } as unknown as Request;
    const res = mockRes();
    const next = vi.fn() as unknown as NextFunction;

    await authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 404 when an authenticated non-counterpart requests a renter profile", async () => {
    getRenter.mockRejectedValue(new Error("Profile not found"));
    const req = {
      user: { id: 99 },
      params: { userId: "4" }
    } as unknown as Request;
    const res = mockRes();
    const controller = new PublicProfileController();

    await controller.getRenter(req, res);

    expect(getRenter).toHaveBeenCalledWith(99, 4);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Profile not found" });
  });
});
