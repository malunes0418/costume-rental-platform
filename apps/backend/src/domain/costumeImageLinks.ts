import { literal, type FindAttributeOptions } from "sequelize";
import type { CostumeWithImages } from "../dto";

export type CostumeImageVariant = "photo" | "cutout";

/** Everything about an image except its bytes, which can be megabytes of base64. */
export const COSTUME_IMAGE_LIST_ATTRIBUTES: FindAttributeOptions = [
  "id",
  "costume_id",
  "is_primary",
  [literal("`CostumeImages`.`cutout_url` IS NOT NULL"), "has_cutout"]
];

export function costumeImagePath(imageId: number, variant: CostumeImageVariant): string {
  return `/api/costumes/images/${imageId}/${variant}`;
}

type ImageRow = { id: number; costume_id: number; is_primary: boolean; has_cutout?: number | boolean };

export function toImageLink(image: ImageRow) {
  return {
    id: image.id,
    costume_id: image.costume_id,
    is_primary: Boolean(image.is_primary),
    image_url: costumeImagePath(image.id, "photo"),
    cutout_url: image.has_cutout ? costumeImagePath(image.id, "cutout") : null
  };
}

/** Plain costume whose images are links to the image route instead of inline data. */
export function withImageLinks(costume: { toJSON(): object }): CostumeWithImages {
  const json = costume.toJSON() as Record<string, unknown> & { CostumeImages?: ImageRow[] };
  return { ...json, CostumeImages: (json.CostumeImages ?? []).map(toImageLink) } as unknown as CostumeWithImages;
}

const INLINE_IMAGE = /^data:(image\/(?:jpeg|png|webp|gif|avif));base64,(.+)$/s;
const BARE_BASE64 = /^[A-Za-z0-9+/]{40,}={0,2}$/;

export type ResolvedImage = { type: string; body: Buffer } | { redirect: string };

/** Turns a stored image value into bytes, or a redirect for files and web addresses. */
export function resolveStoredImage(source: string): ResolvedImage | null {
  const inline = INLINE_IMAGE.exec(source);
  if (inline) return { type: inline[1], body: Buffer.from(inline[2], "base64") };
  if (source.startsWith("/uploads/") || /^https?:\/\//.test(source)) return { redirect: source };
  if (BARE_BASE64.test(source)) return { type: "image/jpeg", body: Buffer.from(source, "base64") };
  return null;
}
