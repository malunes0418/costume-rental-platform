"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export function SiteFooter() {
  const { user } = useAuth();
  const hasShop = Boolean(user?.vendor_status && user.vendor_status !== "NONE");

  return (
    <footer className="mt-auto bg-coral text-ink">
      <div className="shell flex flex-wrap items-center justify-between gap-x-10 gap-y-5 pb-12 pt-11">
        <h2 className="m-0 max-w-[12em] text-[clamp(38px,4.6vw,58px)] leading-none">
          {hasShop ? "What else is in your closet?" : "Your closet has a second life. Rent it out."}
        </h2>
        <Link
          href={hasShop ? "/vendor/inventory/new" : "/vendor/apply"}
          className={buttonVariants({ variant: "ink", size: "lg" })}
        >
          {hasShop ? "Add a costume" : "Open your shop"}
        </Link>
      </div>
    </footer>
  );
}
