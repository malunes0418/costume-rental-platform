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
import { CreditCard, ShoppingBag, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./NotificationBell";
import { MessageCenterButton } from "@/components/chat/MessageCenterButton";
import { useCart } from "../lib/CartContext";
import { CartDrawer } from "./CartDrawer";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { categoryFilters } from "@/components/marketplace/constants";
import { CostumeSearch } from "@/components/search/CostumeSearch";

function CategoryNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = pathname === "/" ? searchParams.get("category") || "" : "";

  return (
    <nav className="hidden items-center gap-5 lg:flex" aria-label="Shop">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="inline-flex items-center gap-1 text-sm text-foreground">
            Categories
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48 rounded-md p-1">
          {categoryFilters.map(({ value, label }) => {
            const href = value ? `/?category=${encodeURIComponent(value)}` : "/";
            return (
              <DropdownMenuItem key={value || "all"} asChild className="cursor-pointer rounded-sm px-3 py-2 text-sm">
                <Link href={href} className={cn(activeCategory === value && "font-medium")}>
                  {label}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <Link href="/" className="text-sm text-foreground hover:text-primary">
        All costumes
      </Link>
    </nav>
  );
}

function NavbarInner() {
  const { user, logout } = useAuth();
  const { totalUnread } = useMessenger();
  const { openCart, cartCount } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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

  const handleLogout = useCallback(async () => {
    await logout();
    setMenuOpen(false);
    router.replace("/login");
  }, [logout, router]);

  return (
    <>
      <header className="shop-header sticky top-0 z-50 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-5 px-4 md:px-6">
          <Link href="/" aria-label="SnapCos home" className="shrink-0">
            <BrandLogo priority size="md" />
          </Link>

          <Suspense fallback={<div className="hidden lg:block" />}>
            <CategoryNav />
          </Suspense>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <Suspense fallback={<div className="hidden h-10 w-40 sm:block" />}>
              <CostumeSearch variant="desktop" />
            </Suspense>

            {user && user.role !== "ADMIN" && <MessageCenterButton />}
            {user && <NotificationBell />}
            {menuOpen ? null : <ThemeToggle />}

            {!user ? (
              <Link
                href="/login"
                className="hidden items-center gap-1.5 text-sm text-foreground hover:text-primary sm:inline-flex"
              >
                <UserRound className="size-4" />
                Account
              </Link>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="hidden items-center gap-1.5 text-sm text-foreground hover:text-primary sm:inline-flex"
                  >
                    <UserRound className="size-4" />
                    Account
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-56 rounded-sm border border-border bg-card p-1 shadow-sm"
                >
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium text-foreground">{user?.name || "Account"}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />

                  {user?.role !== "ADMIN" && (
                    <>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/account/settings">
                          <Settings className="size-3.5 text-muted-foreground" />
                          Settings
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/reservations">
                          <CalendarDays className="size-3.5 text-muted-foreground" />
                          Orders
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/messages">
                          <ChatBubbleIcon className="size-3.5 text-muted-foreground" />
                          Messages
                          {totalUnread > 0 ? (
                            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{totalUnread}</span>
                          ) : null}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/wishlist">
                          <Heart className="size-3.5 text-muted-foreground" />
                          Wishlist
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  {user?.role === "ADMIN" && (
                    <>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/admin">
                          <Shield className="size-3.5 text-muted-foreground" />
                          Admin
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  {user?.role !== "ADMIN" && (
                    <>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/vendor">
                          <Store className="size-3.5 text-muted-foreground" />
                          Vendor dashboard
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm">
                        <Link href="/vendor/subscription">
                          <CreditCard className="size-3.5 text-muted-foreground" />
                          Subscription
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}

                  <DropdownMenuItem
                    onClick={() => void handleLogout()}
                    className="cursor-pointer gap-2 rounded-sm px-3 py-2 text-sm text-destructive focus:text-destructive"
                  >
                    <LogOut className="size-3.5" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {user?.role !== "ADMIN" ? (
              <button
                onClick={() => {
                  if (!user) {
                    router.push("/login");
                    return;
                  }
                  openCart();
                }}
                aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : "Open cart"}
                className="relative hidden items-center gap-1.5 text-sm text-foreground hover:text-primary sm:inline-flex"
              >
                <ShoppingBag className="size-4" />
                Cart
                {cartCount > 0 ? (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                ) : null}
              </button>
            ) : null}

            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex size-9 items-center justify-center rounded-sm text-foreground hover:bg-muted lg:hidden"
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
        <div className="border-t border-border px-4 py-2 sm:hidden">
          <Suspense fallback={null}>
            <CostumeSearch variant="mobile" />
          </Suspense>
        </div>
      </header>

      {menuOpen &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 top-[7.25rem] z-50 bg-background lg:hidden">
            <div className="flex h-full flex-col overflow-y-auto px-4 pb-12 pt-4">
              {pathname === "/" && (
                <Suspense fallback={null}>
                  <MobileCategoryNav onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              )}

              <nav className="mt-4 flex flex-col" aria-label="Mobile navigation">
                {user?.role !== "ADMIN" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      if (!user) {
                        router.push("/login");
                        return;
                      }
                      openCart();
                    }}
                    className="flex items-center border-b border-border py-3 text-left text-sm text-foreground"
                  >
                    Cart
                    {cartCount > 0 ? (
                      <span className="ml-auto text-xs tabular-nums text-muted-foreground">{cartCount}</span>
                    ) : null}
                  </button>
                ) : null}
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
                    className="flex items-center border-b border-border py-3 text-sm text-foreground"
                  >
                    <span>{label}</span>
                    {badge != null && badge > 0 ? (
                      <span className="ml-auto text-xs tabular-nums text-muted-foreground">{badge}</span>
                    ) : null}
                  </Link>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-3 pt-8">
                {!user ? (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-10 w-full items-center justify-center rounded-sm border border-border text-sm"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-10 w-full items-center justify-center rounded-sm bg-primary text-sm font-medium text-primary-foreground"
                    >
                      Sign up
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex h-10 w-full items-center justify-center rounded-sm border border-border text-sm text-destructive"
                  >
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
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Categories</p>
      <div className="flex flex-col">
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
                "border-b border-border py-2.5 text-sm text-muted-foreground",
                isActive && "font-medium text-foreground"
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
