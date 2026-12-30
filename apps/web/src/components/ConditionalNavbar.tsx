"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { hasStorefrontChrome } from "@/lib/storefrontPaths";
import { Navbar } from "./Navbar";

function ConditionalNavbarInner() {
  const pathname = usePathname();

  if (!hasStorefrontChrome(pathname)) return null;

  return <Navbar />;
}

export function ConditionalNavbar() {
  return (
    <Suspense fallback={null}>
      <ConditionalNavbarInner />
    </Suspense>
  );
}
