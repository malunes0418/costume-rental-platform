"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { MessageCenterButton } from "@/components/chat/MessageCenterButton";
import { NotificationBell } from "@/components/NotificationBell";
import { AccountMenu, type AccountLink } from "@/components/shell/AccountMenu";
import { Sparkle } from "@/components/snap/art";
import { BubbleIcon, HangerIcon, SearchIcon, SparkleIcon } from "@/components/snap/icons";
import { PhoneTabBar } from "@/components/snap/PhoneTabBar";
import { HeaderNavLink, SnapHeader } from "@/components/snap/SnapHeader";
import { useAuth, type AuthUser } from "@/lib/auth";
import { useCart } from "@/lib/CartContext";
import { useMessenger } from "@/lib/MessengerContext";
import { useSaved } from "@/lib/SavedContext";
import { cn } from "@/lib/utils";

/** Pages that bring their own header, or none. */
function hasOwnHeader(pathname: string) {
  return /^\/(admin|vendor(?!\/apply)|oauth|login|register|snap)(\/|$)/.test(pathname);
}

/** Checking out has its own bar at the bottom of the phone. */
function hidesTabs(pathname: string) {
  return pathname === "/cart" || pathname.startsWith("/payments");
}

function shopLink(user: AuthUser | null) {
  return user?.vendor_status && user.vendor_status !== "NONE"
    ? { href: "/vendor", label: "My shop" }
    : { href: "/vendor/apply", label: "Rent out your costumes" };
}

/** The count, with one gold spark when another look lands in the cart. */
function CartLink() {
  const { cartCount, cartLandings } = useCart();
  // This header comes and goes between pages. Only what lands while it's here gets a spark.
  const [before] = useState(cartLandings);
  return (
    <span className="relative">
      <HeaderNavLink link={{ href: "/cart", label: "Cart", count: cartCount }} className="px-2 lg:px-3" />
      {cartLandings > before ? (
        <Sparkle
          key={cartLandings}
          className="pointer-events-none absolute -right-1.5 -top-1 size-6 animate-spark-out text-gold"
        />
      ) : null}
    </span>
  );
}

export function RenterShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const { savedIds } = useSaved();
  const { totalUnread } = useMessenger();

  if (hasOwnHeader(pathname)) {
    return <div className="flex flex-1 flex-col">{children}</div>;
  }

  const isAdmin = user?.role === "ADMIN";
  const shop = shopLink(user);
  const links = isAdmin
    ? [{ href: "/admin", label: "Team" }]
    : [
        shop,
        ...(user
          ? [
              { href: "/wishlist", label: "Saved", count: savedIds.size },
              { href: "/reservations", label: "Rentals" }
            ]
          : [])
      ];
  const accountLinks: AccountLink[] = isAdmin
    ? [{ href: "/admin", label: "Team" }]
    : [
        { href: "/account/settings", label: "Your details" },
        { href: "/wishlist", label: "Saved" },
        { href: "/reservations", label: "Rentals" },
        shop
      ];
  const showTabs = !isAdmin && !hidesTabs(pathname);

  return (
    <>
      <SnapHeader
        links={links}
        tools={
          user ? (
            <>
              <MessageCenterButton className="mx-3 hidden lg:inline-flex" />
              {isAdmin ? null : (
                <CartLink />
              )}
              <NotificationBell />
              <AccountMenu links={accountLinks} />
            </>
          ) : isLoading ? (
            // Holds the space, so the links beside it don't jump when we know who this is.
            <span aria-hidden="true" className="invisible px-2">
              Log in
            </span>
          ) : (
            <Link href="/login" className="inline-flex min-h-11 items-center px-2 underline underline-offset-[5px]">
              Log in
            </Link>
          )
        }
      />
      {/* Clears the phone tabs. A footer does that itself, so its colour runs behind them. */}
      <div
        className={cn(
          "flex flex-1 flex-col",
          showTabs && "max-lg:not-has-[>footer]:pb-[104px] max-lg:[&>footer]:pb-[76px]"
        )}
      >
        {children}
      </div>
      {showTabs ? (
        <PhoneTabBar
          tabs={[
            { href: "/", label: "Explore", icon: SearchIcon, exact: true },
            { href: "/wishlist", label: "Saved", icon: SparkleIcon },
            { href: "/reservations", label: "Rentals", icon: HangerIcon },
            { href: "/messages", label: "Messages", icon: BubbleIcon, count: totalUnread }
          ]}
          hand={{ href: "/snap", label: "Snap: pick a costume for me" }}
        />
      ) : null}
    </>
  );
}
