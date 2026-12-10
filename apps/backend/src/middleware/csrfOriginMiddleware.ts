import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isAllowedBrowserOrigin(originHeader: string | undefined) {
  if (!originHeader) return false;
  try {
    const allowed = new URL(env.frontendBaseUrl);
    const candidate = new URL(originHeader);
    if (candidate.origin === allowed.origin) return true;
    if (process.env.NODE_ENV === "production") return false;
    const localHost = candidate.hostname === "localhost" || candidate.hostname === "127.0.0.1";
    return localHost && candidate.protocol === allowed.protocol;
  } catch {
    return false;
  }
}

function originAllowed(originHeader: string | undefined) {
  return isAllowedBrowserOrigin(originHeader);
}

/**
 * Mitigates CSRF for cookie-authenticated mutating requests by requiring
 * Origin/Referer to match FRONTEND_BASE_URL. Bearer-token clients skip this
 * check (they are not automatically sent by browsers on cross-site form posts).
 */
export function csrfOriginMiddleware(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  if (req.path.startsWith("/api/webhooks") || req.originalUrl.startsWith("/api/webhooks")) {
    return next();
  }

  const authHeader = req.headers.authorization;
  const hasBearer = typeof authHeader === "string" && authHeader.toLowerCase().startsWith("bearer ");
  if (hasBearer) {
    return next();
  }

  const cookieToken = req.cookies?.["crp.token"];
  if (!cookieToken) {
    return next();
  }

  const origin = req.get("Origin");
  const referer = req.get("Referer");
  if (originAllowed(origin) || originAllowed(referer)) {
    return next();
  }

  return res.status(403).json({ message: "Cross-site request blocked" });
}
