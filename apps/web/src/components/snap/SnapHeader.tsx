"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

import { keepInStrip } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type HeaderLink = {
  href: string;
  label: string;
  /** Said after the label, as in "Saved, 2". */
  count?: number;
  /** Only light up on this exact page. */
  exact?: boolean;
};

export type HeaderTone = "coral" | "ink";

export function SnapLogo({ tone = "coral", href = "/", className }: { tone?: HeaderTone; href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="SnapCos home" className="mr-auto block shrink-0 rounded-lg">
      <Image
        src={tone === "coral" ? "/brand/lockup-on-coral.svg" : "/brand/lockup-on-ink.svg"}
        alt="SnapCos"
        width={159}
        height={58}
        priority
        unoptimized
        className={cn("h-[50px] w-auto sm:h-[58px]", className)}
      />
    </Link>
  );
}

function isCurrent(pathname: string, { href, exact }: HeaderLink) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNavLink({ link, className }: { link: HeaderLink; className?: string }) {
  const pathname = usePathname();
  const current = isCurrent(pathname, link);
  return (
    <Link
      href={link.href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 items-center whitespace-nowrap rounded-md underline-offset-[5px] outline-offset-0",
        current ? "underline" : "no-underline hover:underline",
        className
      )}
    >
      {link.label}
      {link.count ? `, ${link.count}` : ""}
    </Link>
  );
}

type SnapHeaderProps = {
  tone?: HeaderTone;
  home?: string;
  links?: HeaderLink[];
  /** Bell, messages and account, always shown. */
  tools?: ReactNode;
  /** Shown before the logo on a wide screen, such as the shop's name. */
  label?: string;
  navLabel?: string;
  /** Lets a long set of links scroll on phones instead of hiding. */
  scrollLinks?: boolean;
};

/** Coral for people renting, near-black for shops and the team. */
export function SnapHeader({
  tone = "coral",
  home = "/",
  links = [],
  tools,
  navLabel = "Main",
  scrollLinks = false
}: SnapHeaderProps) {
  const pathname = usePathname();
  const strip = useRef<HTMLElement>(null);

  // On a phone the current page can sit past the edge of the strip.
  useEffect(() => {
    const nav = strip.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current) nav.scrollLeft += current.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
  }, [pathname]);

  return (
    <header className={cn("font-semibold", tone === "coral" ? "bg-coral text-ink" : "bg-ink text-white")}>
      <div className="shell flex items-center gap-x-6 py-2 sm:py-3">
        <SnapLogo tone={tone} href={home} />
        <nav aria-label={navLabel} className={cn("items-center gap-x-6", scrollLinks ? "hidden xl:flex" : "hidden lg:flex")}>
          {links.map((link) => (
            <HeaderNavLink key={link.href} link={link} />
          ))}
        </nav>
        {tools ? <div className="flex items-center gap-x-1 sm:gap-x-2">{tools}</div> : null}
      </div>
      {scrollLinks ? (
        <nav ref={strip} aria-label={navLabel} onFocus={keepInStrip} className="no-scrollbar shell scroll-px-4 flex gap-x-6 overflow-x-auto py-1 xl:hidden">
          {links.map((link) => (
            <HeaderNavLink key={link.href} link={link} />
          ))}
        </nav>
      ) : null}
    </header>
  );
}
