import { describe, expect, it } from "vitest";
import { mergeIncomingMessage, mergeLoadedMessages } from "./conversationMessages";
import type { ConversationMessage } from "./conversations";

function message(partial: Partial<ConversationMessage> & Pick<ConversationMessage, "id" | "content">): ConversationMessage {
  return {
    conversation_id: 1,
    sender_id: 7,
    costume_id: null,
    reservation_id: null,
    created_at: "2026-12-26T00:00:00.000Z",
    ...partial,
  };
}

describe("mergeIncomingMessage", () => {
  it("replaces the optimistic row when the socket echo arrives first", () => {
    const pending = message({ id: -1, content: "e2e ping" });
    const incoming = message({ id: 42, content: "e2e ping" });
    expect(mergeIncomingMessage([pending], incoming)).toEqual([incoming]);
  });

  it("ignores a socket echo that is already in the thread", () => {
    const saved = message({ id: 42, content: "e2e ping" });
    expect(mergeIncomingMessage([saved], saved)).toEqual([saved]);
  });
});

describe("mergeLoadedMessages", () => {
  it("drops the optimistic row once the reload includes the sent message", () => {
    const pending = message({ id: -1, content: "hello" });
    const saved = message({ id: 9, content: "hello" });
    expect(mergeLoadedMessages([pending], [saved])).toEqual([saved]);
  });

  it("keeps a second identical send that the reload has not stored yet", () => {
    const first = message({ id: 9, content: "hello" });
    const pending = message({ id: -2, content: "hello" });
    expect(mergeLoadedMessages([first, pending], [first])).toEqual([first, pending]);
  });
});
