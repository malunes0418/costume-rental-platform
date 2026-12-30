"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BROWSE_ALL_HREF } from "@/lib/browseView";
import { hasStorefrontChrome } from "@/lib/storefrontPaths";

const GROUPS = [
  {
    title: "Rent",
    links: [
      { href: BROWSE_ALL_HREF, label: "Browse costumes" },
      { href: "/reservations", label: "My bookings" },
      { href: "/wishlist", label: "Wishlist" },
    ],
  },
  {
    title: "Shops",
    links: [
      { href: "/vendor", label: "Rent out your costumes" },
      { href: "/vendor/subscription", label: "Shop plan" },
    ],
  },
] as const;

export function SiteFooter() {
  const pathname = usePathname();
  // Messages fills the screen below the header, so a footer would push it out of view.
  if (!hasStorefrontChrome(pathname) || pathname.startsWith("/messages")) return null;

  return (
    <footer className="bg-brand-field-ink text-brand-cream">
      <div className="mx-auto flex max-w-[1400px] flex-wrap gap-x-16 gap-y-10 px-4 py-14 md:px-6">
        <div className="flex-[1_1_16rem]">
          <BrandLogo size="lg" tone="dark" />
          <p className="mt-4 max-w-[32ch] opacity-85">
            Costumes from independent shops, booked for the day you need them.
          </p>
        </div>
        {GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title} className="min-w-36">
            <p className="font-bold text-brand-gold">{group.title}</p>
            <ul className="mt-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-block py-1.5 underline-offset-4 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
