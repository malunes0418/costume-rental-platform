"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { ShopShell } from "@/components/shop/ShopShell";
import { useAuth } from "@/lib/auth";

/** The shop side of the site. Anyone else is sent back to where they belong. */
export function ShopGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // Opening a shop still happens on the renter side of the site.
  const applying = pathname === "/vendor/apply";
  const away = applying || isLoading ? null : !user ? `/login?next=${encodeURIComponent(pathname)}` : user.role === "ADMIN" ? "/admin" : null;

  useEffect(() => {
    if (away) router.replace(away);
  }, [away, router]);

  if (applying) return children;
  if (!user || away) return <div className="min-h-dvh bg-ink" />;
  return <ShopShell userId={user.id}>{children}</ShopShell>;
}
