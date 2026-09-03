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
    expect(presence.connect(4, "sock-a")).toEqual(expect.objectContaining({ becameOnline: true }));
    expect(presence.connect(4, "sock-b")).toEqual(expect.objectContaining({ becameOnline: false }));
    expect(presence.isOnline(4)).toBe(true);

    expect(presence.disconnect(4, "sock-a")).toEqual(expect.objectContaining({ wentOffline: false }));
    expect(presence.isOnline(4)).toBe(true);
    expect(User.update).not.toHaveBeenCalled();
  });

  it("persists last_active_at only when the last connection disconnects", async () => {
    presence.connect(4, "sock-a");
    presence.connect(4, "sock-b");

    const first = presence.disconnect(4, "sock-a");
    expect(User.update).not.toHaveBeenCalled();
    await expect(presence.persistLastActiveAtIfCurrent(4, first.generation)).resolves.toBeNull();
    expect(User.update).not.toHaveBeenCalled();

    const last = presence.disconnect(4, "sock-b");
    expect(last.wentOffline).toBe(true);
    expect(presence.isOnline(4)).toBe(false);
    const persisted = await presence.persistLastActiveAtIfCurrent(4, last.generation);
    expect(persisted).toEqual(expect.any(Date));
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

  it("normalizes BIGINT string userIds with Number()", async () => {
    expect(presence.connect("12" as unknown as number, "sock-a")).toEqual(
      expect.objectContaining({ becameOnline: true })
    );
    expect(presence.isOnline("12" as unknown as number)).toBe(true);
    expect(presence.isOnline(12)).toBe(true);

    const { wentOffline, generation } = presence.disconnect("12" as unknown as number, "sock-a");
    expect(wentOffline).toBe(true);
    await presence.persistLastActiveAtIfCurrent(12, generation);
    expect(User.update).toHaveBeenCalledWith(
      { last_active_at: expect.any(Date) },
      { where: { id: 12 } }
    );
  });

  it("treats a duplicate connect of the same connectionId as idempotent", () => {
    expect(presence.connect(4, "sock-a")).toEqual(expect.objectContaining({ becameOnline: true }));
    expect(presence.connect(4, "sock-a")).toEqual(expect.objectContaining({ becameOnline: false }));
    expect(presence.isOnline(4)).toBe(true);

    expect(presence.disconnect(4, "sock-a")).toEqual(expect.objectContaining({ wentOffline: true }));
    expect(presence.isOnline(4)).toBe(false);
  });

  it("treats disconnect of an unknown connection as safe", () => {
    expect(presence.disconnect(4, "missing")).toEqual(
      expect.objectContaining({ wentOffline: false })
    );
    expect(presence.isOnline(4)).toBe(false);
    expect(User.update).not.toHaveBeenCalled();

    presence.connect(4, "sock-a");
    expect(presence.disconnect(4, "other")).toEqual(
      expect.objectContaining({ wentOffline: false })
    );
    expect(presence.isOnline(4)).toBe(true);
    expect(User.update).not.toHaveBeenCalled();
  });

  it("increments generation when membership changes, not on duplicate or unknown ids", () => {
    const first = presence.connect(4, "sock-a");
    expect(first).toEqual({ becameOnline: true, generation: 1 });
    expect(presence.connect(4, "sock-a")).toEqual({ becameOnline: false, generation: 1 });
    expect(presence.connect(4, "sock-b")).toEqual({ becameOnline: false, generation: 2 });
    expect(presence.disconnect(4, "missing")).toEqual({ wentOffline: false, generation: 2 });
    expect(presence.disconnect(4, "sock-a")).toEqual({ wentOffline: false, generation: 3 });
    expect(presence.disconnect(4, "sock-b")).toEqual({ wentOffline: true, generation: 4 });
  });

  it("does not persist last_active_at when a new connection arrives before update runs", async () => {
    presence.connect(4, "sock-a");
    const { wentOffline, generation } = presence.disconnect(4, "sock-a");
    expect(wentOffline).toBe(true);
    expect(User.update).not.toHaveBeenCalled();

    presence.connect(4, "sock-b");
    expect(presence.isOnline(4)).toBe(true);

    await expect(presence.persistLastActiveAtIfCurrent(4, generation)).resolves.toBeNull();
    expect(User.update).not.toHaveBeenCalled();
  });

  it("does not call User.update if the user reconnects before the write", async () => {
    presence.connect(4, "sock-a");
    const { generation } = presence.disconnect(4, "sock-a");

    const persist = presence.persistLastActiveAtIfCurrent(4, generation);
    presence.connect(4, "sock-b");
    expect(presence.isOnline(4)).toBe(true);

    await expect(persist).resolves.toBeNull();
    expect(User.update).not.toHaveBeenCalled();
  });

  it("treats stillOnlineAt as isOnline even after a later tab bumps generation", () => {
    const { generation } = presence.connect(4, "sock-a");
    expect(presence.stillOnlineAt(4, generation)).toBe(true);

    presence.connect(4, "sock-b");
    expect(presence.generationOf(4)).toBeGreaterThan(generation);
    expect(presence.isOnline(4)).toBe(true);
    expect(presence.stillOnlineAt(4, generation)).toBe(true);

    presence.disconnect(4, "sock-a");
    presence.disconnect(4, "sock-b");
    expect(presence.stillOnlineAt(4, generation)).toBe(false);
  });

  it("swallows User.update errors instead of rejecting", async () => {
    const err = new Error("db down");
    vi.mocked(User.update).mockRejectedValue(err);
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);

    presence.connect(4, "sock-a");
    const { generation } = presence.disconnect(4, "sock-a");
    await expect(presence.persistLastActiveAtIfCurrent(4, generation)).resolves.toBeNull();
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});
