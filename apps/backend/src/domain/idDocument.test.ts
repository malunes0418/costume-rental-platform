import { describe, expect, it } from "vitest";
import { resolveIdDocument } from "./idDocument";

describe("resolveIdDocument", () => {
  it("decodes an inline image and trusts the file bytes over a mismatched label", () => {
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const resolved = resolveIdDocument(`data:image/jpeg;base64,${png}`);
    expect(resolved.kind).toBe("inline");
    if (resolved.kind !== "inline") return;
    expect(resolved.contentType).toBe("image/png");
    expect(resolved.body.length).toBeGreaterThan(10);
  });

  it("keeps uploaded files on disk", () => {
    expect(resolveIdDocument("/uploads/ids/passport.png")).toEqual({
      kind: "file",
      path: "/uploads/ids/passport.png"
    });
  });

  it("redirects remote documents", () => {
    expect(resolveIdDocument("https://example.com/id.pdf")).toEqual({
      kind: "redirect",
      url: "https://example.com/id.pdf"
    });
  });
});
