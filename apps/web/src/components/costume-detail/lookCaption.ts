export interface GalleryImage {
  src: string;
  alt: string;
  isPrimary?: boolean;
}

export function lookCaption(index: number, total: number, isPrimary?: boolean) {
  if (total < 1) return "Photo 0 of 0";

  if (isPrimary || index === 0) {
    return total === 1 ? "Main photo" : `Photo ${index + 1} of ${total} · Main`;
  }

  return `Photo ${index + 1} of ${total}`;
}
