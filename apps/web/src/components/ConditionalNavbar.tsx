"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";

function isVendorConsolePath(pathname: string) {
  return pathname === "/vendor" || pathname.startsWith("/vendor/");
}

function ConditionalNavbarInner() {
  const pathname = usePathname();

  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/oauth") ||
    pathname === "/login" ||
    pathname === "/register" ||
    isVendorConsolePath(pathname)
  ) {
    return null;
  }

  return <Navbar />;
}

export function ConditionalNavbar() {
  return (
    <Suspense fallback={null}>
      <ConditionalNavbarInner />
    </Suspense>
  );
}
