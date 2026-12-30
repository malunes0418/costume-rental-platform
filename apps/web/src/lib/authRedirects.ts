export type RedirectUser = {
  role?: string | null;
  vendor_status?: string | null;
};

const BLOCKED_POST_LOGIN_PREFIXES = ["/admin", "/vendor", "/login", "/register", "/oauth"];
const ALLOWED_PUBLIC_PROFILE_PREFIXES = ["/users/", "/vendors/"];

function isAllowedPublicProfilePath(pathname: string) {
  return ALLOWED_PUBLIC_PROFILE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isBlockedPostLoginPath(pathname: string) {
  if (isAllowedPublicProfilePath(pathname)) {
    return false;
  }
  return BLOCKED_POST_LOGIN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function getDefaultPostLoginPath(user: RedirectUser | null | undefined) {
  if (user?.role === "ADMIN") {
    return "/admin";
  }

  if (user?.vendor_status && user.vendor_status !== "NONE") {
    return "/vendor";
  }

  return "/";
}

export function sanitizeInternalNext(next: string | null | undefined, fallback = "/") {
  if (!next) {
    return fallback;
  }

  const trimmedNext = next.trim();
  if (!trimmedNext.startsWith("/") || trimmedNext.startsWith("//")) {
    return fallback;
  }

  const pathname = trimmedNext.split(/[?#]/, 1)[0] || "/";
  if (isBlockedPostLoginPath(pathname)) {
    return fallback;
  }

  return trimmedNext;
}

export function resolvePostLoginPath(user: RedirectUser | null | undefined, next: string | null | undefined) {
  const defaultPath = getDefaultPostLoginPath(user);
  const trimmedNext = next?.trim() ?? "";
  const pathname = trimmedNext.split(/[?#]/, 1)[0] || "/";

  if (isAllowedPublicProfilePath(pathname)) {
    const sanitized = sanitizeInternalNext(next, "");
    if (sanitized) {
      return sanitized;
    }
  }

  if (user?.role === "ADMIN") {
    return defaultPath;
  }

  // Shops rent too: someone with a shop who was looking at a costume goes back to it.
  return sanitizeInternalNext(next, defaultPath);
}
