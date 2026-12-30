"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { MessageCenterButton } from "@/components/chat/MessageCenterButton";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { NotificationBell } from "@/components/NotificationBell";
import { AccountMenu } from "@/components/shell/AccountMenu";
import { BoxIcon, BubbleIcon, HangerIcon, TodayIcon } from "@/components/snap/icons";
import { PhoneTabBar } from "@/components/snap/PhoneTabBar";
import { SnapHeader, type HeaderLink } from "@/components/snap/SnapHeader";
import { Stage } from "@/components/snap/Stage";
import { useMessenger } from "@/lib/MessengerContext";
import { groupRentals, isForToday } from "@/lib/shopDesk";
import { ShopProvider, useShop } from "@/lib/ShopContext";
import type { VendorProfile } from "@/lib/vendor";

const TODAY: HeaderLink = { href: "/vendor", label: "Today", exact: true };
const COSTUMES: HeaderLink = { href: "/vendor/inventory", label: "Costumes" };
const RENTALS: HeaderLink = { href: "/vendor/reservations", label: "Rentals" };
const EARNINGS: HeaderLink = { href: "/vendor/earnings", label: "Earnings" };
const SETTINGS: HeaderLink = { href: "/vendor/settings", label: "Settings" };

/** Nothing to run yet: applying, or fixing an application, comes first. */
const mustApplyFirst = (status: VendorProfile["vendorStatus"]) => status === "NONE" || status === "REJECTED";

function Header({ status }: { status: VendorProfile["vendorStatus"] | null }) {
  if (status && mustApplyFirst(status)) return null;
  const links =
    status === null || status === "APPROVED" ? [TODAY, COSTUMES, RENTALS, EARNINGS, SETTINGS] : [TODAY, COSTUMES, SETTINGS];
  return (
    <SnapHeader
      tone="ink"
      home="/vendor"
      navLabel="Your shop"
      links={links}
      tools={
        <>
          <MessageCenterButton className="mx-3 hidden lg:inline-flex" />
          <NotificationBell tone="ink" />
          <AccountMenu
            links={[
              EARNINGS,
              SETTINGS,
              { href: "/vendor/subscription", label: "Pro membership" },
              { href: "/account/settings", label: "Your details" },
              { href: "/", label: "Rent a costume" }
            ]}
          />
        </>
      }
    />
  );
}

/** A costume form has its own bar at the bottom of the phone. */
function hidesTabs(pathname: string) {
  return /^\/vendor\/inventory\/.+/.test(pathname);
}

function Frame({ children }: { children: ReactNode }) {
  const { profile, reservations } = useShop();
  const { totalUnread } = useMessenger();
  const pathname = usePathname();
  const router = useRouter();
  const status = profile.vendorStatus;
  const mustApply = mustApplyFirst(status);
  const approved = status === "APPROVED";

  useEffect(() => {
    if (mustApply) router.replace("/vendor/apply");
  }, [mustApply, router]);

  if (mustApply) return <div className="min-h-dvh bg-ink" />;

  const jobs = approved ? groupRentals(reservations, profile.fee_rate).todo.filter((job) => isForToday(job)).length : 0;
  const showTabs = approved && !hidesTabs(pathname);
  return (
    <>
      <div className={showTabs ? "flex flex-1 flex-col pb-[104px] lg:pb-0" : "flex flex-1 flex-col"}>{children}</div>
      {showTabs ? (
        <PhoneTabBar
          tabs={[
            { href: "/vendor", label: "Today", icon: TodayIcon, exact: true, count: jobs },
            { href: "/vendor/inventory", label: "Costumes", icon: HangerIcon },
            { href: "/vendor/reservations", label: "Rentals", icon: BoxIcon },
            { href: "/vendor/messages", label: "Messages", icon: BubbleIcon, count: totalUnread }
          ]}
          hand={{ href: "/vendor/inventory/new", label: "Add a costume" }}
        />
      ) : null}
    </>
  );
}

export function ShopShell({ userId, children }: { userId: number; children: ReactNode }) {
  return (
    <ShopProvider
      userId={userId}
      header={(shop) => <Header status={shop?.profile.vendorStatus ?? null} />}
      loading={
        <>
          <Stage tone="ink" title={"\u00a0"} />
          <main aria-busy="true" className="shell shell-narrow grid gap-4 pt-4 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-[270px] animate-pulse rounded-[22px] bg-tile" />
            ))}
          </main>
        </>
      }
      failed={(retry) => (
        <>
          <Stage tone="ink" title="Your shop" />
          <main className="shell shell-narrow pb-16 pt-5">
            <LoadFailure message="Check your connection and try again." onRetry={retry} />
          </main>
        </>
      )}
    >
      <Frame>{children}</Frame>
    </ShopProvider>
  );
}
