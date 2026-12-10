export function isInlineIdDocument(url: string): boolean {
  const value = url.trim();
  if (/^data:image\//i.test(value)) return true;
  if (/\/api\/admin\/vendors\/\d+\/id-document(?:\?|#|$)/.test(value)) return true;
  return /\.(png|jpe?g|gif|webp)(\?|#|$)/i.test(value);
}
