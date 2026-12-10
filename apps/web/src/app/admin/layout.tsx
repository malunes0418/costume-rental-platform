"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { adminGetOverview } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { PageStage } from "@/components/motion/PageStage";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand/BrandLogo";
import {
  StackIcon,
  CardStackIcon,
  CalendarIcon,
  PersonIcon,
  ExitIcon,
  HamburgerMenuIcon,
  LockClosedIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  ReaderIcon,
  ChatBubbleIcon,
  ArchiveIcon,
  GearIcon,
} from "@radix-ui/react-icons";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: "pendingVendors" | "flaggedCostumes" | "openReports" | "openDisputes" | "pendingPayouts";
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: StackIcon },
  { href: "/admin/inventory", label: "Inventory", icon: CubeIcon },
  { href: "/admin/moderation", label: "Moderation", icon: ExclamationTriangleIcon, badgeKey: "openReports" },
  { href: "/admin/vendors", label: "Vendors", icon: CardStackIcon, badgeKey: "pendingVendors" },
  { href: "/admin/reservations", label: "Reservations", icon: CalendarIcon },
  { href: "/admin/disputes", label: "Disputes", icon: ChatBubbleIcon, badgeKey: "openDisputes" },
  { href: "/admin/payouts", label: "Payouts", icon: ArchiveIcon, badgeKey: "pendingPayouts" },
  { href: "/admin/users", label: "Users", icon: PersonIcon },
  { href: "/admin/audit", label: "Audit", icon: ReaderIcon },
  { href: "/admin/settings", label: "Settings", icon: GearIcon },
];

type BadgeCounts = Partial<Record<NonNullable<NavItem["badgeKey"]>, number>>;

type AdminSidebarProps = {
  initials: string;
  name?: string;
  onLogout: () => void;
  onNavigate: () => void;
  pathname: string;
  badges: BadgeCounts;
};

function NavBadge({ count }: { count?: number }) {
  if (!count || count <= 0) return null;
  return (
    <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-lg bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-amber-300">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function AdminSidebar({
  initials,
  name,
  onLogout,
  onNavigate,
  pathname,
  badges,
}: AdminSidebarProps) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-[oklch(0.30_0.015_30)] bg-[oklch(0.17_0.02_30)] text-[oklch(0.94_0.012_60)]">
      <div className="flex h-20 items-center justify-between gap-3 border-b border-[oklch(0.30_0.015_30)] px-6">
        <div className="space-y-2">
          <BrandLogo
            size="md"
            className="[&_.text-foreground]:text-[oklch(0.94_0.012_60)]"
          />
          <p className="pl-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-primary">
            Ops console
          </p>
        </div>
        <div className="flex size-8 items-center justify-center rounded-xl border border-[oklch(0.30_0.015_30)] bg-[oklch(0.22_0.02_30)] text-[oklch(0.94_0.012_60)]">
          <LockClosedIcon className="size-3.5" />
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {NAV.map(({ href, label, icon: Icon, badgeKey }) => {
          const isActive = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          const badgeCount =
            badgeKey === "openReports"
              ? (badges.openReports || 0) + (badges.flaggedCostumes || 0)
              : badgeKey
                ? badges[badgeKey]
                : undefined;
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold uppercase tracking-widest transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-[oklch(0.78_0.02_60)] hover:bg-white/5 hover:text-[oklch(0.94_0.012_60)]"
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{label}</span>
              {!isActive ? <NavBadge count={badgeCount} /> : null}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-[oklch(0.30_0.015_30)] px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[oklch(0.30_0.015_30)] bg-[oklch(0.22_0.02_30)] text-[10px] font-bold uppercase text-[oklch(0.94_0.012_60)]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold leading-none text-[oklch(0.94_0.012_60)]">
              {name || "Admin"}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-[oklch(0.72_0.02_60)]">Super admin</p>
          </div>
          <ThemeToggle />
        </div>
        <div className="flex">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-destructive/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-red-300 transition-colors hover:bg-destructive/15"
          >
            <ExitIcon className="size-3" /> Log out
          </button>
        </div>
      </div>
    </aside>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState<BadgeCounts>({});

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    adminGetOverview()
      .then((overview) => {
        setBadges({
          pendingVendors: overview.queues.pendingVendors,
          flaggedCostumes: overview.queues.flaggedCostumes,
          openReports: overview.queues.openReports,
          openDisputes: overview.queues.openDisputes,
          pendingPayouts: overview.queues.pendingPayouts,
        });
      })
      .catch(() => setBadges({}));
  }, [user, pathname]);

  if (isAuthLoading || !user || user.role !== "ADMIN") return null;

  const initials = user.name
    ? user.name.split(" ").map((namePart) => namePart[0]).join("").slice(0, 2).toUpperCase()
    : "A";

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden page-bg">
      <div className="hidden md:flex">
        <AdminSidebar
          initials={initials}
          name={user.name}
          onLogout={() => void handleLogout()}
          onNavigate={() => setSidebarOpen(false)}
          pathname={pathname}
          badges={badges}
        />
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-brand-ink/20 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <AdminSidebar
              initials={initials}
              name={user.name}
              onLogout={() => void handleLogout()}
              onNavigate={() => setSidebarOpen(false)}
              pathname={pathname}
              badges={badges}
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-16 items-center justify-between border-b border-border px-4 md:hidden">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
            className="flex size-9 items-center justify-center rounded-xl border border-border text-foreground"
          >
            <HamburgerMenuIcon className="size-4" />
          </button>
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" variant="mark" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Admin
            </p>
          </div>
          <ThemeToggle />
        </div>

        <main className="flex-1 overflow-y-auto bg-muted/40">
          <PageStage>{children}</PageStage>
        </main>
      </div>
    </div>
  );
}
