import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";
import { env } from "../config/env";
import {
  COSTUME_IMAGE_SLOTS,
  CostumeImage,
  type CostumeImageCreationAttributes,
  type CostumeImageSlot
} from "../models/CostumeImage";
import { resolveUploadAbsolutePath } from "../utils/fileStorage";

const MAX_SIDE = 2000;
const MAX_IMAGES = 15;
const COSTUME_FOLDER = "public/costumes";
const READABLE_FORMATS = new Set(["jpeg", "png", "webp"]);
const DATA_URL = /^data:image\/(?:jpeg|jpg|png|webp);base64,/;
const COSTUME_UPLOAD = /^\/uploads\/public\/[\w./-]+$/;

export type StoredCostumeImage = { image_url: string; width: number; height: number };

function readImageInput(entry: unknown): { url: string; slot: CostumeImageSlot | null } | null {
  if (typeof entry === "string") return { url: entry, slot: null };
  if (!entry || typeof entry !== "object") return null;
  const { image_url, slot } = entry as { image_url?: unknown; slot?: unknown };
  if (typeof image_url !== "string") return null;
  return { url: image_url, slot: COSTUME_IMAGE_SLOTS.find((known) => known === slot) ?? null };
}

export class CostumeImageService {
  /** Turns the photo upright, drops its metadata (including where it was taken) and caps its size. */
  async store(source: Buffer): Promise<StoredCostumeImage> {
    let output: { data: Buffer; info: { width: number; height: number } };
    try {
      const image = sharp(source, { failOn: "error" });
      const { format } = await image.metadata();
      if (!format || !READABLE_FORMATS.has(format)) {
        throw new Error("unsupported format");
      }
      output = await image
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 84, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new Error("We couldn't read that photo. Try a JPEG, PNG or WebP.");
    }

    const folder = path.join(env.fileUploadDir, COSTUME_FOLDER);
    await fs.mkdir(folder, { recursive: true });
    const filename = `${randomUUID()}.jpg`;
    await fs.writeFile(path.join(folder, filename), output.data);
    return {
      image_url: `/uploads/${COSTUME_FOLDER}/${filename}`,
      width: output.info.width,
      height: output.info.height
    };
  }

  /** The size as a person sees it, after any rotation stored in the file. */
  async measure(imageUrl: string): Promise<{ width: number; height: number } | null> {
    try {
      const source = DATA_URL.test(imageUrl)
        ? Buffer.from(imageUrl.slice(imageUrl.indexOf(",") + 1), "base64")
        : COSTUME_UPLOAD.test(imageUrl)
          ? await fs.readFile(resolveUploadAbsolutePath(imageUrl))
          : null;
      if (!source) return null;
      const { width, height, orientation } = await sharp(source).metadata();
      if (!width || !height) return null;
      return orientation && orientation >= 5 ? { width: height, height: width } : { width, height };
    } catch {
      return null;
    }
  }

  /** Replaces a costume's photos. Only our own uploads, or photos it already had, are accepted. */
  async replaceImages(costumeId: number, images: unknown[]) {
    const existing = await CostumeImage.findAll({ where: { costume_id: costumeId } });
    const known = new Map(existing.map((image) => [image.image_url, image]));
    const rows: CostumeImageCreationAttributes[] = [];

    for (const entry of images.slice(0, MAX_IMAGES)) {
      const input = readImageInput(entry);
      if (!input) continue;
      const before = known.get(input.url);
      if (!before && !DATA_URL.test(input.url) && !COSTUME_UPLOAD.test(input.url)) {
        throw new Error("Upload costume photos before saving the listing");
      }
      const size =
        before?.width && before.height
          ? { width: before.width, height: before.height }
          : await this.measure(input.url);
      if (!before && !size) {
        throw new Error("One of the photos couldn't be read. Upload it again.");
      }
      rows.push({
        costume_id: costumeId,
        image_url: input.url,
        is_primary: rows.length === 0,
        width: size?.width ?? null,
        height: size?.height ?? null,
        slot: input.slot
      });
    }

    await CostumeImage.destroy({ where: { costume_id: costumeId } });
    if (rows.length) await CostumeImage.bulkCreate(rows);
  }
}
