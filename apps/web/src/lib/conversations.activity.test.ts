import { describe, expect, it } from "vitest";
import { formatActivityStatus } from "./conversations";

const now = new Date("2026-12-10T02:30:00.000Z");

describe("formatActivityStatus", () => {
  it("says Active now while a socket is connected", () => {
    expect(formatActivityStatus({ is_online: true, last_active_at: null }, now)).toBe("Active now");
  });

  it("says Active now when the last heartbeat is under a minute old", () => {
    expect(
      formatActivityStatus({ is_online: false, last_active_at: "2026-12-10T02:29:24.000Z" }, now)
    ).toBe("Active now");
  });

  it("uses a relative last-active phrase after that minute", () => {
    expect(
      formatActivityStatus({ is_online: false, last_active_at: "2026-12-10T02:00:00.000Z" }, now)
    ).toBe("Last active 30 minutes ago");
  });

  it("says Offline when there is no activity timestamp", () => {
    expect(formatActivityStatus({ is_online: false, last_active_at: null }, now)).toBe("Offline");
  });
});
