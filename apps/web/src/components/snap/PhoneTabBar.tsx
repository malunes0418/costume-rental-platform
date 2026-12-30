"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

import { SnapHand, Sparkle } from "@/components/snap/art";
import { cn } from "@/lib/utils";

export type PhoneTab = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  count?: number;
  exact?: boolean;
};

type PhoneTabBarProps = {
  /** Exactly four: two each side of the hand. */
  tabs: [PhoneTab, PhoneTab, PhoneTab, PhoneTab];
  hand: { href: string; label: string };
};

export function PhoneTabBar({ tabs, hand }: PhoneTabBarProps) {
  const pathname = usePathname();
  // Phones have no hero, so on Explore the hand gives one snap to show what it does.
  const showOff = pathname === "/";

  const tab = ({ href, label, icon: Icon, count, exact }: PhoneTab) => {
    const on = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        aria-current={on ? "page" : undefined}
        className={cn(
          "relative grid min-h-12 min-w-0 content-end justify-items-center gap-0.5 rounded-lg text-xs font-semibold no-underline",
          on ? "text-ink" : "text-muted-foreground"
        )}
      >
        <Icon />
        <span className="max-w-full truncate">{label}</span>
        {count ? (
          <span className="absolute left-1/2 top-0 ml-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral px-1 text-[11px] font-bold text-ink">
            {count > 9 ? "9+" : count}
            <span className="sr-only"> waiting</span>
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Phone menu"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_1fr_88px_1fr_1fr] items-end border-t border-line bg-white px-1.5 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 lg:hidden"
    >
      {tabs.slice(0, 2).map(tab)}
      <Link
        href={hand.href}
        aria-label={hand.label}
        className="relative -mt-10 grid size-[78px] place-items-center justify-self-center rounded-full border-[5px] border-white bg-coral text-ink active:scale-95"
      >
        <SnapHand
          className={cn("h-[54px] origin-[15%_100%]", showOff && "animate-hand-snap [animation-delay:900ms]")}
        />
        {showOff ? (
          <Sparkle className="absolute -right-1 -top-2 size-7 animate-spark-fly text-gold [animation-delay:1080ms]" />
        ) : null}
      </Link>
      {tabs.slice(2).map(tab)}
    </nav>
  );
}
