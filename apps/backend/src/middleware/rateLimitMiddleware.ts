import rateLimit from "express-rate-limit";
import type { Request } from "express";

/** Session rehydration hits GET /api/auth/me on every page. That is not a login attempt. */
export function isAuthSessionRead(req: Pick<Request, "method" | "path" | "originalUrl">): boolean {
  if (req.method !== "GET") return false;
  return req.path === "/me" || req.originalUrl.split("?")[0] === "/api/auth/me";
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Try again later." },
  skip: (req) => isAuthSessionRead(req)
});

export const webhookRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many webhook requests" }
});

export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many uploads. Try again later." }
});
