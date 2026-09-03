import { describe, expect, it, vi } from "vitest";
import { createSocketEmitters, userRoom } from "./socketEmitters";

describe("userRoom", () => {
  it("builds a per-user room name with Number()", () => {
    expect(userRoom(7)).toBe("user:7");
    expect(userRoom("7" as unknown as number)).toBe("user:7");
  });
});

describe("createSocketEmitters", () => {
  it("emits typing through io.to(user:id), never io.emit", () => {
    const emit = vi.fn();
    const to = vi.fn(() => ({ emit }));
    const io = { to, emit: vi.fn() };
    const { emitToUser } = createSocketEmitters(io);

    const payload = { conversation_id: 11, user_id: 4, typing: true };
    emitToUser(7, "typing", payload);

    expect(to).toHaveBeenCalledWith("user:7");
    expect(emit).toHaveBeenCalledWith("typing", payload);
    expect(io.emit).not.toHaveBeenCalled();
  });

  it("emits presence through io.to(user:id), never io.emit", () => {
    const emit = vi.fn();
    const to = vi.fn(() => ({ emit }));
    const io = { to, emit: vi.fn() };
    const { emitToUser } = createSocketEmitters(io);

    const payload = { user_id: 4, is_online: true, last_active_at: null };
    emitToUser(9, "presence", payload);

    expect(to).toHaveBeenCalledWith("user:9");
    expect(to).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith("presence", payload);
    expect(io.emit).not.toHaveBeenCalled();
  });
});
