import { describe, expect, it } from "vitest";
import { resolveStoredImage, toImageLink } from "./costumeImageLinks";

describe("toImageLink", () => {
  it("replaces image data with links", () => {
    expect(toImageLink({ id: 40, costume_id: 7, is_primary: true, has_cutout: 1 })).toEqual({
      id: 40,
      costume_id: 7,
      is_primary: true,
      image_url: "/api/costumes/images/40/photo",
      cutout_url: "/api/costumes/images/40/cutout"
    });
    expect(toImageLink({ id: 41, costume_id: 7, is_primary: false, has_cutout: 0 }).cutout_url).toBeNull();
  });
});

describe("resolveStoredImage", () => {
  it("decodes data URLs", () => {
    expect(resolveStoredImage(`data:image/webp;base64,${Buffer.from("hi").toString("base64")}`)).toEqual({
      type: "image/webp",
      body: Buffer.from("hi")
    });
  });

  it("treats bare base64 as JPEG", () => {
    const body = Buffer.alloc(60, 1);
    expect(resolveStoredImage(body.toString("base64"))).toEqual({ type: "image/jpeg", body });
  });

  it("redirects to uploads and web addresses", () => {
    expect(resolveStoredImage("/uploads/a.png")).toEqual({ redirect: "/uploads/a.png" });
    expect(resolveStoredImage("https://cdn.test/a.png")).toEqual({ redirect: "https://cdn.test/a.png" });
  });

  it("refuses anything that could run as a page", () => {
    expect(resolveStoredImage("data:text/html;base64,PGI+")).toBeNull();
    expect(resolveStoredImage("data:image/svg+xml;base64,PHN2Zz4=")).toBeNull();
    expect(resolveStoredImage("javascript:alert(1)")).toBeNull();
  });
});
