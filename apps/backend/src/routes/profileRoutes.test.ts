import { describe, expect, it, vi } from "vitest";

vi.mock("../middleware/authMiddleware", () => ({
  authMiddleware: function authMiddleware(_req: unknown, _res: unknown, next: () => void) {
    next();
  }
}));
vi.mock("../controllers/PublicProfileController", () => ({
  PublicProfileController: class PublicProfileController {
    getVendor() {}
    getRenter() {}
  }
}));

import profileRoutes from "./profileRoutes";

function routeLayer(path: string) {
  return (profileRoutes.stack as Array<{ route?: { path: string; stack: Array<{ name: string }> } }>).find(
    (layer) => layer.route?.path === path
  )?.route;
}

describe("profileRoutes auth", () => {
  it("keeps vendor public profiles unauthenticated", () => {
    const route = routeLayer("/vendors/:userId");
    expect(route).toBeDefined();
    expect(route!.stack.map((layer) => layer.name)).not.toContain("authMiddleware");
  });

  it("requires auth on renter profiles so strangers get 401", () => {
    const route = routeLayer("/users/:userId");
    expect(route).toBeDefined();
    expect(route!.stack.map((layer) => layer.name)).toContain("authMiddleware");
  });
});
