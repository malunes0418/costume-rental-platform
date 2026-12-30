type ReadableParams = { toString(): string };

/** The home page shows until the visitor searches, filters or asks for everything. */
export function isLandingView(pathname: string, params: ReadableParams): boolean {
  return pathname === "/" && params.toString() === "";
}

export const BROWSE_ALL_HREF = "/?browse=all";
