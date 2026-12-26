"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useCallback, Suspense } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../lib/auth";
import { useMessenger } from "../lib/MessengerContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  HamburgerMenuIcon as Menu,
  Cross1Icon as X,
  HeartIcon as Heart,
  CalendarIcon as CalendarDays,
  ChatBubbleIcon,
  ExitIcon as LogOut,
  DashboardIcon as Store,
  ChevronDownIcon as ChevronDown,
  LockClosedIcon as Shield,
  GearIcon as Settings,
} from "@radix-ui/react-icons";
import { CreditCard, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./NotificationBell";
import { MessageCenterButton } from "@/components/chat/MessageCenterButton";
import { useCart } from "../lib/CartContext";
import { CartDrawer } from "./CartDrawer";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { categoryFilters } from "@/components/marketplace/constants";
import { resolveApiAsset } from "@/lib/assets";
import { CostumeSearch } from "@/components/search/CostumeSearch";

function CategoryNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = pathname === "/" ? searchParams.get("category") || "" : "";

  if (pathname !== "/") return null;

  return (
    <nav
      className="navbar-category-rail overflow-x-auto border-t border-border/60"
      aria-label="Browse categories"
    >
      <div className="mx-auto flex w-max min-w-full max-w-[1400px] items-center gap-1.5 px-4 py-2.5 md:px-6">
        {categoryFilters.map(({ value, label }) => {
          const params = new URLSearchParams(searchParams.toString());
          if (value) {
            params.set("category", value);
          } else {
            params.delete("category");
          }
          params.delete("page");
          const href = params.toString() ? `/?${params.toString()}` : "/";
          const isActive = activeCategory === value;

          return (
            <Link
              key={value || "all"}
              href={href}
              className={cn(
                "navbar-category-pill text-muted-foreground",
                isActive && "navbar-category-pill--active"
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function NavbarInner() {
  const { user, logout } = useAuth();
  const { totalUnread } = useMessenger();
  const { openCart, cartCount } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  const handleLogout = useCallback(async () => {
    await logout();
    setMenuOpen(false);
    router.replace("/login");
  }, [logout, router]);

  const userAvatar = user ? (
    <Avatar className="size-7 shrink-0 border border-primary/25 ring-2 ring-transparent transition-[box-shadow] group-hover:ring-primary/15">
      {user.avatar_url ? (
        <AvatarImage
          src={resolveApiAsset(user.avatar_url)}
          alt={user.name ?? "Profile"}
          className="object-cover"
        />
      ) : null}
      <AvatarFallback className="bg-primary/10 text-[10px] font-bold uppercase tracking-wider text-primary">
        {initials}
      </AvatarFallback>
    </Avatar>
  ) : null;

  return (
    <>
      <header
        className={cn(
          "navbar-shell border-b border-border bg-card",
          scrolled && "navbar-shell--scrolled"
        )}
      >
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 md:h-16 md:gap-6 md:px-6">
          <Link
            href="/"
            aria-label="SnapCos home"
            className="shrink-0"
          >
            <BrandLogo priority size="md" />
          </Link>

          <Suspense fallback={<div className="hidden flex-1 md:block" />}>
            <CostumeSearch variant="desktop" />
          </Suspense>

          <div className="ml-auto flex items-center gap-1.5 md:gap-2">
            {user && user.role !== "ADMIN" && <MessageCenterButton />}
            {user && <NotificationBell />}
            {user && user.role !== "ADMIN" && (
              <button
                onClick={() => openCart()}
                aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : "Open cart"}
                className="navbar-utility-btn"
              >
                <span className="relative">
                  <ShoppingBag className="size-4" />
                  {cartCount > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {cartCount > 9 ? "9+" : cartCount}
                    </span>
                  ) : null}
                </span>
              </button>
            )}
            {menuOpen ? null : <ThemeToggle />}

            {!user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Sign up
                </Link>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="group hidden items-center gap-2 rounded-md border border-transparent px-2 py-1 transition-colors hover:border-border hover:bg-muted focus:outline-none sm:flex"
                  >
                    {userAvatar}
                    <span className="max-w-[7rem] truncate text-sm font-medium text-foreground">
                      {user?.name?.split(" ")[0] || "Account"}
                    </span>
                    <ChevronDown className="size-3 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-64 overflow-hidden rounded-lg border border-border bg-card p-0 shadow-sm"
                >
                  <div className="border-b border-border px-4 py-3">
                    <p className="text-sm font-semibold leading-tight text-foreground">
                      {user?.name || "Account"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user?.email}</p>
                  </div>

                  {user?.role !== "ADMIN" && (
                    <>
                      <div className="py-1.5">
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/account/settings">
                            <Settings className="size-3.5 shrink-0 text-muted-foreground" />
                            Settings
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/reservations">
                            <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" />
                            Orders
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/messages">
                            <ChatBubbleIcon className="size-3.5 shrink-0 text-muted-foreground" />
                            Messages
                            {totalUnread > 0 ? (
                              <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold tabular-nums text-primary-foreground">
                                {totalUnread > 9 ? "9+" : totalUnread}
                              </span>
                            ) : null}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/wishlist">
                            <Heart className="size-3.5 shrink-0 text-muted-foreground" />
                            Wishlist
                          </Link>
                        </DropdownMenuItem>
                      </div>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  {user?.role === "ADMIN" && (
                    <>
                      <div className="py-1.5">
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/admin">
                            <Shield className="size-3.5 shrink-0 text-muted-foreground" />
                            Admin
                          </Link>
                        </DropdownMenuItem>
                      </div>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  {user?.role !== "ADMIN" && (
                    <>
                      <div className="py-1.5">
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/vendor">
                            <Store className="size-3.5 shrink-0 text-muted-foreground" />
                            Vendor dashboard
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm">
                          <Link href="/vendor/subscription">
                            <CreditCard className="size-3.5 shrink-0 text-muted-foreground" />
                            Subscription
                          </Link>
                        </DropdownMenuItem>
                      </div>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  <div className="py-1.5">
                    <DropdownMenuItem
                      onClick={() => void handleLogout()}
                      className="cursor-pointer gap-3 rounded-md px-4 py-2.5 text-sm text-destructive focus:text-destructive"
                    >
                      <LogOut className="size-3.5 shrink-0" />
                      Log out
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="navbar-mobile-menu-btn border border-border"
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        <Suspense fallback={null}>
          <CategoryNav />
        </Suspense>

      </header>

      {menuOpen &&
        mounted &&
        createPortal(
          <div className="navbar-mobile-drawer fixed inset-0 top-14 z-50 bg-background">
            <div className="flex h-full flex-col overflow-y-auto px-6 pb-12 pt-6">
              <Suspense fallback={null}>
                <CostumeSearch variant="mobile" onNavigate={() => setMenuOpen(false)} />
              </Suspense>

              {pathname === "/" && (
                <Suspense fallback={null}>
                  <MobileCategoryNav onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              )}

              {user && (
                <div className="mb-6 mt-6 flex items-center gap-4 border-b border-border pb-6">
                  <Avatar className="size-12 shrink-0 border border-primary/25">
                    {user.avatar_url ? (
                      <AvatarImage
                        src={resolveApiAsset(user.avatar_url)}
                        alt={user.name ?? "Profile"}
                        className="object-cover"
                      />
                    ) : null}
                    <AvatarFallback className="bg-primary/10 text-sm font-bold uppercase tracking-wider text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-foreground">
                      {user.name || "Account"}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              )}

              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {(
                  [
                    { href: "/", label: "All costumes" },
                    ...(user
                      ? [
                          ...(user?.role !== "ADMIN"
                            ? [
                                { href: "/reservations", label: "Orders" },
                                {
                                  href: "/messages",
                                  label: "Messages",
                                  badge: totalUnread,
                                },
                                { href: "/wishlist", label: "Wishlist" },
                                { href: "/account/settings", label: "Settings" },
                              ]
                            : []),
                          ...(user?.role === "ADMIN"
                            ? [{ href: "/admin", label: "Admin" }]
                            : [
                                { href: "/vendor", label: "Vendor dashboard" },
                                { href: "/vendor/subscription", label: "Subscription" },
                              ]),
                        ]
                      : []),
                  ] as Array<{ href: string; label: string; badge?: number }>
                ).map(({ href, label, badge }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center border-b border-border/50 py-4 text-base font-medium text-foreground transition-colors last:border-0 hover:text-primary"
                  >
                    <span>{label}</span>
                    {badge != null && badge > 0 ? (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold tabular-nums text-primary-foreground">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : null}
                  </Link>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-3 pt-8">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Theme
                  </span>
                  <ThemeToggle />
                </div>

                {!user ? (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-11 w-full items-center justify-center rounded-md border border-border text-sm font-medium"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-11 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground"
                    >
                      Sign up
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex h-11 w-full items-center justify-center rounded-md border border-border text-sm font-medium text-destructive"
                  >
                    <LogOut className="mr-2.5 size-3.5" />
                    Log out
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <CartDrawer />
    </>
  );
}

function MobileCategoryNav({ onNavigate }: { onNavigate: () => void }) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category") || "";

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        Categories
      </p>
      <div className="flex flex-wrap gap-2">
        {categoryFilters.map(({ value, label }) => {
          const params = new URLSearchParams(searchParams.toString());
          if (value) params.set("category", value);
          else params.delete("category");
          params.delete("page");
          const href = params.toString() ? `/?${params.toString()}` : "/";
          const isActive = activeCategory === value;

          return (
            <Link
              key={value || "all"}
              href={href}
              onClick={onNavigate}
              className={cn(
                "navbar-category-pill text-muted-foreground",
                isActive && "navbar-category-pill--active"
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarInner />
    </Suspense>
  );
}
