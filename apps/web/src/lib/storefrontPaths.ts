/** Pages that carry the renter header and footer. Admin, shop console and sign-in have their own. */
export function hasStorefrontChrome(pathname: string): boolean {
  if (pathname === "/vendor" || pathname.startsWith("/vendor/")) return false;
  if (pathname === "/login" || pathname === "/register") return false;
  return !pathname.startsWith("/admin") && !pathname.startsWith("/oauth");
}
