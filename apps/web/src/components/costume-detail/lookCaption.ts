export interface GalleryImage {
  src: string;
  alt: string;
  isPrimary?: boolean;
}

export function lookCaption(index: number, total: number, isPrimary?: boolean) {
  if (total < 1) return "LOOK 0 OF 0";

  const role =
    isPrimary || index === 0
      ? "FRONT"
      : index === total - 1 && total > 2
        ? "DETAIL"
        : `ANGLE ${index + 1}`;

  return `LOOK ${index + 1} OF ${total} · ${role}`;
}
