export type CostumeImageRef = {
  image_url?: string | null;
  is_primary?: boolean | null;
};

export function pickPrimaryCostumeImageUrl(images: CostumeImageRef[] | null | undefined): string | null {
  if (!images?.length) return null;
  const primary = images.find((image) => image.is_primary && image.image_url);
  const chosen = primary ?? images.find((image) => image.image_url);
  return chosen?.image_url ?? null;
}
