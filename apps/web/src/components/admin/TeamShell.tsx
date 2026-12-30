"use client";

import type { ReactNode } from "react";

import { NotificationBell } from "@/components/NotificationBell";
import { AccountMenu } from "@/components/shell/AccountMenu";
import { SnapHeader } from "@/components/snap/SnapHeader";
import { queueCounts } from "@/lib/teamDesk";
import { TeamProvider, useTeam } from "@/lib/TeamContext";

function Header() {
  const { overview } = useTeam();
  const counts = overview ? queueCounts(overview) : null;
  return (
    <SnapHeader
      tone="ink"
      home="/admin"
      navLabel="The team"
      scrollLinks
      links={[
        { href: "/admin", label: "Waiting", exact: true },
        { href: "/admin/reservations", label: "Rentals" },
        { href: "/admin/inventory", label: "Costumes", count: counts?.costumes },
        { href: "/admin/vendors", label: "Shops", count: counts?.shops },
        { href: "/admin/users", label: "Users" },
        { href: "/admin/disputes", label: "Disputes", count: counts?.disputes },
        { href: "/admin/refunds", label: "Refunds", count: counts?.refunds },
        { href: "/admin/payouts", label: "Payouts", count: counts?.payouts },
        { href: "/admin/audit", label: "Audit" },
        { href: "/admin/settings", label: "Settings" }
      ]}
      tools={
        <>
          <NotificationBell tone="ink" />
          <AccountMenu
            links={[
              { href: "/account/settings", label: "Your details" },
              { href: "/", label: "See the site" }
            ]}
          />
        </>
      }
    />
  );
}

export function TeamShell({ children }: { children: ReactNode }) {
  return (
    <TeamProvider>
      <Header />
      <div className="flex flex-1 flex-col">{children}</div>
    </TeamProvider>
  );
}
