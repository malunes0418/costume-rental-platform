"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";

import { SnapHand, Sparkle } from "@/components/snap/art";
import { doorHand, throughSpark } from "@/lib/sparkDoor";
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

/** Once per visit is enough to show what the hand does. */
let hinted = false;

export function PhoneTabBar({ tabs, hand }: PhoneTabBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isDoor = hand.href === "/snap";
  const [hint] = useState(() => !hinted && isDoor && pathname === "/");

  useEffect(() => {
    if (hint) hinted = true;
  }, [hint]);

  const tab = ({ href, label, icon: Icon, count, exact }: PhoneTab) => {
    const on = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        aria-current={on ? "page" : undefined}
        className={cn(
          "relative grid min-h-12 min-w-0 content-end justify-items-center gap-0.5 rounded-lg text-[13px] font-semibold outline-offset-0 no-underline",
          on ? "text-ink" : "text-muted-foreground"
        )}
      >
        <Icon />
        <span className="max-w-full truncate">{label}</span>
        {count ? (
          <span className="absolute left-1/2 top-0 ml-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[13px] leading-none font-bold text-ink">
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
        onClick={isDoor ? (event) => throughSpark(event, "open", () => router.push(hand.href)) : undefined}
        className="relative -mt-10 grid size-[78px] place-items-center justify-self-center rounded-full border-[5px] border-white bg-coral text-ink transition-transform duration-150 active:scale-95"
      >
        <SnapHand
          {...(isDoor ? doorHand : null)}
          className={cn("h-[54px] origin-[15%_100%]", hint && "animate-hand-snap [animation-delay:1s]")}
        />
        {hint ? (
          <Sparkle className="absolute -right-1 -top-2 size-7 animate-spark-out text-gold [animation-delay:1.1s]" />
        ) : null}
      </Link>
      {tabs.slice(2).map(tab)}
    </nav>
  );
}
