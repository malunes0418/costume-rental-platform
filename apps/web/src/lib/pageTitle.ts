import type { Metadata } from "next";

/**
 * A route's own name for the browser tab. It is always the whole title, because
 * a plain string in a nested layout would drop the site name from the pages below it.
 */
export function pageTitle(title: string, side?: "shop" | "team"): Metadata {
  return { title: { absolute: `${title} | SnapCos${side ? ` ${side}` : ""}` } };
}

/** Public details for a tab title. A slow or missing answer must never hold up the page. */
export async function readForTitle<T>(path: string): Promise<T | null> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(2500), next: { revalidate: 300 } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
