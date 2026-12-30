import { describe, expect, it } from "vitest";

import type { Costume } from "./costumes";
import { photoLook } from "./photo";
import { layRack } from "./rack";

function costume(id: number, width: number, height: number, is_free?: number): Costume {
  return {
    id,
    name: `Costume ${id}`,
    pricing_mode: "PER_DAY",
    is_free,
    CostumeImages: [{ id, costume_id: id, image_url: "x", is_primary: true, width, height }]
  };
}

describe("photoLook", () => {
  it("fills the frame only with portraits close to its shape", () => {
    expect(photoLook({ width: 750, height: 1000 }).fit).toBe("cover");
    expect(photoLook({ width: 2000, height: 1500 }).fit).toBe("contain");
    expect(photoLook({ width: 450, height: 1000 }).fit).toBe("contain");
    expect(photoLook({}).fit).toBe("contain");
  });

  it("knows which photos stay sharp when big", () => {
    expect(photoLook({ width: 1024, height: 1365 }).big).toBe(true);
    expect(photoLook({ width: 750, height: 1000 }).big).toBe(false);
    expect(photoLook({ width: 270, height: 340 }).small).toBe(true);
  });
});

describe("layRack", () => {
  it("never gives a small photo a big spot", () => {
    const rows = layRack(Array.from({ length: 12 }, (_, i) => costume(i, 300, 400)));
    expect(rows.every((row) => !row.big)).toBe(true);
  });

  it("leads with a sharp photo and keeps every costume once", () => {
    const list = Array.from({ length: 13 }, (_, i) => costume(i, i % 3 === 2 ? 1500 : 500, i % 3 === 2 ? 2000 : 700));
    const rows = layRack(list, { wideTiles: 1 });
    expect(rows[0].big).toBe(true);
    expect(new Set(rows.map((row) => row.costume.id)).size).toBe(13);
  });

  it("does not enlarge a booked costume", () => {
    const list = Array.from({ length: 8 }, (_, i) => costume(i, 1500, 2000, 0));
    expect(layRack(list).some((row) => row.big)).toBe(false);
  });

  it("leaves a short list even", () => {
    expect(layRack([costume(1, 1500, 2000), costume(2, 1500, 2000)]).some((row) => row.big)).toBe(false);
  });
});
