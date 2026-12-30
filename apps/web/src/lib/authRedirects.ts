export type RedirectUser = {
  role?: string | null;
  vendor_status?: string | null;
};

const SIGN_IN_PATHS = ["/login", "/register", "/oauth"];

const within = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

const isTeam = (user: RedirectUser | null | undefined) => user?.role === "ADMIN";
const hasShop = (user: RedirectUser | null | undefined) => Boolean(user?.vendor_status && user.vendor_status !== "NONE");

export function getDefaultPostLoginPath(user: RedirectUser | null | undefined) {
  if (isTeam(user)) return "/admin";
  if (hasShop(user)) return "/vendor";
  return "/";
}

/** Whether this person can use the page once they are in. */
function canOpen(user: RedirectUser | null | undefined, pathname: string) {
  if (SIGN_IN_PATHS.some((prefix) => within(pathname, prefix))) return false;
  if (within(pathname, "/users") || within(pathname, "/vendors")) return true;
  if (isTeam(user)) return within(pathname, "/admin");
  if (within(pathname, "/admin")) return false;
  // Anyone can apply to open a shop. The rest of the shop pages need one.
  if (within(pathname, "/vendor")) return pathname === "/vendor/apply" || hasShop(user);
  return true;
}

/** An address on this site, or null. Browsers read `/\` and `/<tab>/` as the start of another site. */
function ownPath(next: string | null | undefined) {
  const path = next?.trim();
  if (!path || !path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f]/.test(path)) return null;
  return path;
}

/** Back to what they were doing, or to where someone like them starts. */
export function resolvePostLoginPath(user: RedirectUser | null | undefined, next: string | null | undefined) {
  const path = ownPath(next);
  if (path && canOpen(user, path.split(/[?#]/, 1)[0])) return path;
  return getDefaultPostLoginPath(user);
}
