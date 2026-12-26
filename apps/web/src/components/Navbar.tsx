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
import { categoryFilters } from "@/components/marketplace/constants";
import { CostumeSearch } from "@/components/search/CostumeSearch";

function CategoryNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = pathname === "/" ? searchParams.get("category") || "" : "";

  if (pathname !== "/") return null;

  return (
    <nav className="hidden min-w-0 flex-1 items-center gap-4 overflow-x-auto lg:flex" aria-label="Browse categories">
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
              "shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground",
              isActive && "font-medium text-foreground"
            )}
          >
            {label}
          </Link>
        );
      })}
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
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 md:gap-6 md:px-6">
          <Link href="/" aria-label="SnapCos home" className="shrink-0">
            <BrandLogo priority size="md" />
          </Link>

          <Suspense fallback={<div className="hidden flex-1 lg:block" />}>
            <CategoryNav />
          </Suspense>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Suspense fallback={<div className="hidden h-9 w-40 sm:block" />}>
              <CostumeSearch variant="desktop" />
            </Suspense>

            {user && user.role !== "ADMIN" && <MessageCenterButton />}
            {user && <NotificationBell />}
            {user && user.role !== "ADMIN" && (
              <button
                onClick={() => openCart()}
                aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : "Open cart"}
                className="relative inline-flex size-9 items-center justify-center rounded-sm text-foreground hover:bg-muted"
              >
                <ShoppingBag className="size-4" />
                {cartCount > 0 ? (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                ) : null}
              </button>
            )}
            {menuOpen ? null : <ThemeToggle />}

            {!user ? (
              <div className="hidden items-center gap-3 sm:flex">
                <Link href="/login" className="shrink-0 whitespace-nowrap text-sm text-muted-foreground hover:text-foreground">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-sm bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Sign up
                </Link>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="hidden text-sm font-medium text-foreground hover:underline sm:inline"
                  >
                    {user?.name?.split(" ")[0] || "Account"}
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
          <div className="fixed inset-0 top-[6.75rem] z-50 bg-background lg:hidden">
            <div className="flex h-full flex-col overflow-y-auto px-4 pb-12 pt-4">
              {pathname === "/" && (
                <Suspense fallback={null}>
                  <MobileCategoryNav onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              )}

              <nav className="mt-4 flex flex-col" aria-label="Mobile navigation">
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
