import { describe, expect, it } from "vitest";
import { isInlineIdDocument } from "./idDocument";

describe("isInlineIdDocument", () => {
  it("treats image data urls and image files as inline previews", () => {
    expect(isInlineIdDocument("data:image/jpeg;base64,abc")).toBe(true);
    expect(isInlineIdDocument("/uploads/id.png")).toBe(true);
    expect(isInlineIdDocument("https://cdn.example.com/id.webp?v=2")).toBe(true);
    expect(isInlineIdDocument("/api/admin/vendors/14/id-document")).toBe(true);
  });

  it("keeps pdfs and unknown files as links", () => {
    expect(isInlineIdDocument("data:application/pdf;base64,abc")).toBe(false);
    expect(isInlineIdDocument("/uploads/id.pdf")).toBe(false);
    expect(isInlineIdDocument("")).toBe(false);
  });
});
