import { describe, expect, it, vi } from "vitest";
import { emitPresenceToCounterparts } from "./presenceEmit";

describe("emitPresenceToCounterparts", () => {
  it("emits presence only to counterpart rooms, never globally or to the subject", async () => {
    const emitToUser = vi.fn();
    const listCounterpartIds = vi.fn().mockResolvedValue([7, 9, 4]);

    await emitPresenceToCounterparts({
      userId: 4,
      isOnline: true,
      lastActiveAt: new Date("2026-04-01T12:00:00.000Z"),
      listCounterpartIds,
      emitToUser
    });

    expect(listCounterpartIds).toHaveBeenCalledWith(4);
    expect(emitToUser).toHaveBeenCalledTimes(2);
    expect(emitToUser).toHaveBeenCalledWith(7, {
      user_id: 4,
      is_online: true,
      last_active_at: new Date("2026-04-01T12:00:00.000Z")
    });
    expect(emitToUser).toHaveBeenCalledWith(9, {
      user_id: 4,
      is_online: true,
      last_active_at: new Date("2026-04-01T12:00:00.000Z")
    });
    expect(emitToUser.mock.calls.map((call) => call[0])).not.toContain(4);
  });

  it("emits is_online false with stored last_active_at when going offline", async () => {
    const emitToUser = vi.fn();
    const lastActiveAt = new Date("2026-09-03T08:00:00.000Z");

    await emitPresenceToCounterparts({
      userId: "7" as unknown as number,
      isOnline: false,
      lastActiveAt,
      listCounterpartIds: async () => [4],
      emitToUser
    });

    expect(emitToUser).toHaveBeenCalledWith(4, {
      user_id: 7,
      is_online: false,
      last_active_at: lastActiveAt
    });
  });
});
