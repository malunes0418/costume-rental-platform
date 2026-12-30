"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { HomeLanding } from "@/components/home/HomeLanding";
import { CatalogResults } from "@/components/marketplace/CatalogResults";
import { MarketplaceLoadingStage } from "@/components/marketplace/MarketplaceLoadingStage";
import { myWishlist } from "@/lib/account";
import { useAuth } from "@/lib/auth";
import { isLandingView } from "@/lib/browseView";

function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!isLoading && user?.role === "ADMIN") router.replace("/admin");
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || user.role === "ADMIN") {
      setSavedIds(new Set());
      return;
    }
    myWishlist()
      .then((list) => setSavedIds(new Set(list.map((item) => item.costume_id))))
      .catch(() => toast.error("Your wishlist did not load, so some hearts may be out of date."));
  }, [user]);

  if (user?.role === "ADMIN") {
    return (
      <p role="status" className="px-6 py-16 font-display text-2xl text-foreground">
        Opening admin
      </p>
    );
  }

  return isLandingView("/", searchParams) ? (
    <HomeLanding savedIds={savedIds} />
  ) : (
    <CatalogResults savedIds={savedIds} />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<MarketplaceLoadingStage />}>
      <HomePage />
    </Suspense>
  );
}
