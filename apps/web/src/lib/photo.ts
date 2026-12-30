import type { Costume, CostumeImage } from "./costumes";

/** Shops post whatever they have, so every layout asks the photo what it can take. */
export type PhotoShape = { width?: number | null; height?: number | null };

export type PhotoLook = {
  /** Portraits close to our frame fill it; everything else is shown whole. */
  fit: "cover" | "contain";
  position: string;
  /** Sharp enough for a double-size spot. */
  big: boolean;
  /** Too small to blow up on the costume page. */
  small: boolean;
};

export function photoLook({ width, height }: PhotoShape): PhotoLook {
  if (!width || !height) return { fit: "contain", position: "50% 50%", big: false, small: false };
  const ratio = width / height;
  const fills = ratio >= 0.66 && ratio <= 0.95;
  return {
    fit: fills ? "cover" : "contain",
    position: fills ? "50% 12%" : "50% 50%",
    big: width >= 1000 && ratio <= 0.95,
    small: width < 600
  };
}

type HasImages = Pick<Costume, "CostumeImages"> | null | undefined;

export function sortedPhotos(costume: HasImages): CostumeImage[] {
  return [...(costume?.CostumeImages ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.id - b.id
  );
}

export function mainPhoto(costume: HasImages): CostumeImage | null {
  return sortedPhotos(costume)[0] ?? null;
}
