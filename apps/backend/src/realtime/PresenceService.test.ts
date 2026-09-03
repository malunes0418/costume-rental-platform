import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../models/User", () => ({
  User: { update: vi.fn() }
}));

import { User } from "../models/User";
import { PresenceService } from "./PresenceService";

describe("PresenceService", () => {
  let presence: PresenceService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(User.update).mockResolvedValue([1] as never);
    presence = new PresenceService();
  });

  it("treats a user as online while at least one connection remains", () => {
    expect(presence.connect(4, "sock-a")).toEqual({ becameOnline: true });
    expect(presence.connect(4, "sock-b")).toEqual({ becameOnline: false });
    expect(presence.isOnline(4)).toBe(true);

    expect(presence.disconnect(4, "sock-a")).toEqual({ wentOffline: false });
    expect(presence.isOnline(4)).toBe(true);
    expect(User.update).not.toHaveBeenCalled();
  });

  it("persists last_active_at only when the last connection disconnects", () => {
    presence.connect(4, "sock-a");
    presence.connect(4, "sock-b");

    presence.disconnect(4, "sock-a");
    expect(User.update).not.toHaveBeenCalled();

    expect(presence.disconnect(4, "sock-b")).toEqual({ wentOffline: true });
    expect(presence.isOnline(4)).toBe(false);
    expect(User.update).toHaveBeenCalledTimes(1);
    expect(User.update).toHaveBeenCalledWith(
      { last_active_at: expect.any(Date) },
      { where: { id: 4 } }
    );
  });

  it("isOnline is false after the last disconnect", () => {
    presence.connect(9, "only");
    expect(presence.isOnline(9)).toBe(true);
    presence.disconnect(9, "only");
    expect(presence.isOnline(9)).toBe(false);
  });

  it("normalizes BIGINT string userIds with Number()", () => {
    expect(presence.connect("12" as unknown as number, "sock-a")).toEqual({
      becameOnline: true
    });
    expect(presence.isOnline("12" as unknown as number)).toBe(true);
    expect(presence.isOnline(12)).toBe(true);

    expect(presence.disconnect("12" as unknown as number, "sock-a")).toEqual({
      wentOffline: true
    });
    expect(User.update).toHaveBeenCalledWith(
      { last_active_at: expect.any(Date) },
      { where: { id: 12 } }
    );
  });

  it("treats a duplicate connect of the same connectionId as idempotent", () => {
    expect(presence.connect(4, "sock-a")).toEqual({ becameOnline: true });
    expect(presence.connect(4, "sock-a")).toEqual({ becameOnline: false });
    expect(presence.isOnline(4)).toBe(true);

    expect(presence.disconnect(4, "sock-a")).toEqual({ wentOffline: true });
    expect(presence.isOnline(4)).toBe(false);
  });

  it("treats disconnect of an unknown connection as safe", () => {
    expect(presence.disconnect(4, "missing")).toEqual({ wentOffline: false });
    expect(presence.isOnline(4)).toBe(false);
    expect(User.update).not.toHaveBeenCalled();

    presence.connect(4, "sock-a");
    expect(presence.disconnect(4, "other")).toEqual({ wentOffline: false });
    expect(presence.isOnline(4)).toBe(true);
    expect(User.update).not.toHaveBeenCalled();
  });
});
