import fs from "fs";
import path from "path";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const uploadDir = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "costume-images-")) as string;
});

vi.mock("../config/env", () => ({ env: { fileUploadDir: uploadDir } }));
vi.mock("../models/CostumeImage", () => ({
  COSTUME_IMAGE_SLOTS: ["FRONT", "BACK", "CLOSE_UP", "EVERYTHING"],
  CostumeImage: { findAll: vi.fn(async () => []), destroy: vi.fn(), bulkCreate: vi.fn() }
}));

import { CostumeImage } from "../models/CostumeImage";
import { CostumeImageService } from "./CostumeImageService";

const service = new CostumeImageService();

function photo(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: "#f36b5a" } });
}

describe("CostumeImageService", () => {
  beforeEach(() => vi.clearAllMocks());
  afterAll(() => fs.rmSync(uploadDir, { recursive: true, force: true }));

  it("turns a sideways phone photo upright and drops its metadata", async () => {
    const sideways = await photo(400, 300).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const stored = await service.store(sideways);
    expect(stored).toMatchObject({ width: 300, height: 400 });
    const saved = await sharp(path.join(uploadDir, stored.image_url.replace("/uploads/", ""))).metadata();
    expect(saved.orientation).toBeUndefined();
    expect(saved.exif).toBeUndefined();
  });

  it("shrinks a huge photo but never enlarges a small one", async () => {
    expect(await service.store(await photo(3000, 4000).jpeg().toBuffer())).toMatchObject({ width: 1500, height: 2000 });
    expect(await service.store(await photo(245, 350).png().toBuffer())).toMatchObject({ width: 245, height: 350 });
  });

  it("refuses files that are not photos", async () => {
    await expect(service.store(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).rejects.toThrow("couldn't read");
  });

  it("saves uploads with their real size and slot", async () => {
    const stored = await service.store(await photo(600, 800).jpeg().toBuffer());
    await service.replaceImages(9, [{ image_url: stored.image_url, slot: "BACK", width: 1, height: 1 }]);
    expect(CostumeImage.bulkCreate).toHaveBeenCalledWith([
      { costume_id: 9, image_url: stored.image_url, is_primary: true, width: 600, height: 800, slot: "BACK" }
    ]);
  });

  it("refuses other sites, private files and path tricks", async () => {
    for (const url of ["https://example.com/a.jpg", "/uploads/ids/1.jpg", "/uploads/public/../proofs/1.jpg"]) {
      await expect(service.replaceImages(9, [url])).rejects.toThrow();
    }
    expect(CostumeImage.destroy).not.toHaveBeenCalled();
  });
});
