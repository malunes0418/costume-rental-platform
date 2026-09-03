import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertCanRelayTyping,
  otherParticipant,
  parsePositiveInt,
  relayTypingEvent,
  stopTypingOnDisconnect,
  TypingTimeouts
} from "./typingRelay";

describe("otherParticipant", () => {
  const conversation = { renter_user_id: 4, vendor_user_id: 7 };

  it("returns the vendor when the renter is the sender", () => {
    expect(otherParticipant(conversation, 4)).toBe(7);
  });

  it("returns the renter when the vendor is the sender", () => {
    expect(otherParticipant(conversation, 7)).toBe(4);
  });

  it("normalizes BIGINT string ids", () => {
    expect(
      otherParticipant({ renter_user_id: "4", vendor_user_id: "7" }, "4" as unknown as number)
    ).toBe(7);
  });

  it("throws when the sender is not a participant", () => {
    expect(() => otherParticipant(conversation, 99)).toThrow(/participant/i);
  });
});

describe("assertCanRelayTyping", () => {
  it("returns the other participant when getForUser succeeds", async () => {
    const getForUser = vi.fn().mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });

    await expect(assertCanRelayTyping(getForUser, 11, 4)).resolves.toEqual({
      conversationId: 11,
      otherUserId: 7
    });
    expect(getForUser).toHaveBeenCalledWith(11, 4);
  });

  it("returns null when getForUser throws (non-participant)", async () => {
    const getForUser = vi.fn().mockRejectedValue(new Error("Conversation not found"));

    await expect(assertCanRelayTyping(getForUser, 11, 99)).resolves.toBeNull();
    expect(getForUser).toHaveBeenCalledWith(11, 99);
  });
});

describe("parsePositiveInt", () => {
  it("parses a positive conversation_id", () => {
    expect(parsePositiveInt(11)).toBe(11);
    expect(parsePositiveInt("11")).toBe(11);
  });

  it("returns null for malformed payloads", () => {
    expect(parsePositiveInt(undefined)).toBeNull();
    expect(parsePositiveInt(null)).toBeNull();
    expect(parsePositiveInt(0)).toBeNull();
    expect(parsePositiveInt(-1)).toBeNull();
    expect(parsePositiveInt("nope")).toBeNull();
    expect(parsePositiveInt({})).toBeNull();
  });
});

describe("TypingTimeouts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fires typing false after 5 seconds when start is not followed by stop", () => {
    const timeouts = new TypingTimeouts();
    const onExpire = vi.fn();
    timeouts.schedule(11, 4, onExpire);

    vi.advanceTimersByTime(4999);
    expect(onExpire).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("resets the 5 second window on repeated start", () => {
    const timeouts = new TypingTimeouts();
    const onExpire = vi.fn();
    timeouts.schedule(11, 4, onExpire);

    vi.advanceTimersByTime(4000);
    timeouts.schedule(11, 4, onExpire);
    vi.advanceTimersByTime(4000);
    expect(onExpire).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("does not fire after clear (typing:stop)", () => {
    const timeouts = new TypingTimeouts();
    const onExpire = vi.fn();
    timeouts.schedule(11, 4, onExpire);
    timeouts.clear(11, 4);

    vi.advanceTimersByTime(5000);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("clearUser clears every timeout for that user and not other users", () => {
    const timeouts = new TypingTimeouts();
    const forFour = vi.fn();
    const forNine = vi.fn();
    timeouts.schedule(11, 4, forFour, 7);
    timeouts.schedule(12, 4, forFour, 8);
    timeouts.schedule(11, 9, forNine, 7);

    expect(timeouts.clearUser(4)).toEqual([
      { conversationId: 11, userId: 4, otherUserId: 7 },
      { conversationId: 12, userId: 4, otherUserId: 8 }
    ]);

    vi.advanceTimersByTime(5000);
    expect(forFour).not.toHaveBeenCalled();
    expect(forNine).toHaveBeenCalledTimes(1);
  });
});

describe("relayTypingEvent", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not emit when getForUser throws for a non-participant", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn().mockRejectedValue(new Error("Conversation not found"));

    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 99,
      typing: true,
      getForUser,
      emitTyping,
      timeouts: new TypingTimeouts()
    });

    expect(emitTyping).not.toHaveBeenCalled();
  });

  it("emits typing to the other participant only", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn().mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });

    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 4,
      typing: true,
      getForUser,
      emitTyping,
      timeouts: new TypingTimeouts()
    });

    expect(emitTyping).toHaveBeenCalledTimes(1);
    expect(emitTyping).toHaveBeenCalledWith(7, {
      conversation_id: 11,
      user_id: 4,
      typing: true
    });
  });

  it("ignores malformed conversation_id payloads", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn();

    await relayTypingEvent({
      payload: { conversation_id: "nope" },
      userId: 4,
      typing: true,
      getForUser,
      emitTyping,
      timeouts: new TypingTimeouts()
    });

    expect(getForUser).not.toHaveBeenCalled();
    expect(emitTyping).not.toHaveBeenCalled();
  });

  it("auto-expires typing after 5 seconds when start is not followed by stop", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn().mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });
    const timeouts = new TypingTimeouts();

    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 4,
      typing: true,
      getForUser,
      emitTyping,
      timeouts
    });

    emitTyping.mockClear();
    vi.advanceTimersByTime(5000);

    expect(emitTyping).toHaveBeenCalledWith(7, {
      conversation_id: 11,
      user_id: 4,
      typing: false
    });
  });

  it("does not auto-expire after typing:stop", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn().mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });
    const timeouts = new TypingTimeouts();

    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 4,
      typing: true,
      getForUser,
      emitTyping,
      timeouts
    });
    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 4,
      typing: false,
      getForUser,
      emitTyping,
      timeouts
    });

    emitTyping.mockClear();
    vi.advanceTimersByTime(5000);
    expect(emitTyping).not.toHaveBeenCalled();
  });
});

describe("stopTypingOnDisconnect", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("emits typing false for active conversations and does not fire the later timeout", async () => {
    const emitTyping = vi.fn();
    const getForUser = vi.fn().mockResolvedValue({
      renter_user_id: 4,
      vendor_user_id: 7
    });
    const timeouts = new TypingTimeouts();

    await relayTypingEvent({
      payload: { conversation_id: 11 },
      userId: 4,
      typing: true,
      getForUser,
      emitTyping,
      timeouts
    });

    emitTyping.mockClear();
    stopTypingOnDisconnect(timeouts, 4, emitTyping);

    expect(emitTyping).toHaveBeenCalledTimes(1);
    expect(emitTyping).toHaveBeenCalledWith(7, {
      conversation_id: 11,
      user_id: 4,
      typing: false
    });

    emitTyping.mockClear();
    vi.advanceTimersByTime(5000);
    expect(emitTyping).not.toHaveBeenCalled();
  });
});
