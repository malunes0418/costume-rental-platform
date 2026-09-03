import { describe, expect, it } from "vitest";
import { resolveConversationCostumeBackfill } from "./conversationCostumeBackfill";

describe("resolveConversationCostumeBackfill", () => {
  it("backfills when all tagged messages agree on one costume", () => {
    expect(resolveConversationCostumeBackfill([null, 5, 5])).toBe(5);
  });

  it("backfills when every message is tagged with the same costume", () => {
    expect(resolveConversationCostumeBackfill([5, 5, 5])).toBe(5);
  });

  it("backfills a single tagged message among untagged ones", () => {
    expect(resolveConversationCostumeBackfill([null, 5, null])).toBe(5);
  });

  it("returns null for mixed costume tags", () => {
    expect(resolveConversationCostumeBackfill([5, 7])).toBeNull();
  });

  it("returns null when mixed tags appear with untagged messages", () => {
    expect(resolveConversationCostumeBackfill([null, 5, 7, 5])).toBeNull();
  });

  it("returns null when every message is untagged", () => {
    expect(resolveConversationCostumeBackfill([null, null])).toBeNull();
  });

  it("returns null for an empty message list", () => {
    expect(resolveConversationCostumeBackfill([])).toBeNull();
  });
});
