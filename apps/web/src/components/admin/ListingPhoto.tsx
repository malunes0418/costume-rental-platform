import { resolveApiAsset } from "@/lib/assets";

export function ListingPhoto({
  url,
  alt,
  className = "size-10 rounded-md object-cover",
}: {
  url?: string | null;
  alt: string;
  className?: string;
}) {
  if (!url) {
    return <span className={`inline-block bg-muted ${className}`} aria-hidden />;
  }
  return (
    <img
      src={resolveApiAsset(url)}
      alt={alt}
      className={`border border-border bg-muted ${className}`}
    />
  );
}
