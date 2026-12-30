const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

/** Small to large. Sizes we do not know, such as "One size" or "120 cm", follow in A to Z order. */
export function sortSizes(sizes: Iterable<string>): string[] {
  const rank = (size: string) => {
    const index = SIZE_ORDER.indexOf(size.trim().toUpperCase());
    return index === -1 ? SIZE_ORDER.length : index;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, "en", { numeric: true }));
}
