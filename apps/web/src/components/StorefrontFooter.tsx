"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { categoryFilters } from "@/components/marketplace/constants";

function hideFooter(pathname: string) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/vendor") ||
    pathname.startsWith("/oauth") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/messages")
  );
}

export function StorefrontFooter() {
  const pathname = usePathname();
  if (hideFooter(pathname)) return null;

  const categories = categoryFilters.filter((category) => category.value);

  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 py-6 md:px-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <BrandLogo size="sm" />
          <p className="max-w-sm text-sm leading-snug text-muted-foreground">
            Premium costume rentals from verified houses. Real prices, ready for the scene.
          </p>
        </div>
        <nav aria-label="Browse categories" className="flex flex-wrap gap-x-4 gap-y-2">
          {categories.map((category) => (
            <Link
              key={category.value}
              href={`/?category=${encodeURIComponent(category.value)}`}
              className="text-xs font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
            >
              {category.label}
            </Link>
          ))}
        </nav>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          © {new Date().getFullYear()} SnapCos
        </p>
      </div>
    </footer>
  );
}
