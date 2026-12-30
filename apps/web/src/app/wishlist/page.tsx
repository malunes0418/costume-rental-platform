"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { CostumeRack } from "@/components/snap/CostumeRack";
import { CostumeTileSkeleton } from "@/components/snap/CostumeTile";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { myWishlist } from "@/lib/account";
import { useAuth } from "@/lib/auth";
import type { Costume } from "@/lib/costumes";
import { useSaved } from "@/lib/SavedContext";

type Saved = { userId: number; costumes: Costume[]; error: string | null };

export default function SavedPage() {
  const { user, isLoading } = useAuth();
  const { isRemoved } = useSaved();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    myWishlist()
      .then((rows) => {
        if (cancelled) return;
        const costumes = rows.map((row) => row.Costume).filter((costume): costume is Costume => Boolean(costume));
        setSaved({ userId, costumes, error: null });
      })
      .catch(() => {
        if (!cancelled) setSaved({ userId, costumes: [], error: "Check your connection and try again." });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  if (!user && !isLoading) return <LoginFirst title="Log in to see what you saved" next="/wishlist" />;

  const page = saved && saved.userId === userId ? saved : null;
  // Letting go of one takes it off the page straight away.
  const costumes = page?.costumes.filter((costume) => !isRemoved(costume.id)) ?? [];

  return (
    <>
      <Stage
        title={costumes.length ? `${costumes.length === 1 ? "One look" : `${costumes.length} looks`} to try on` : "Saved"}
        lead={costumes.length ? "Saving doesn't hold a costume. Pick a day to do that." : undefined}
      />
      <main className="shell shell-narrow pb-16 pt-5">
        {!page ? (
          <div className="rack" aria-busy="true">
            {[0, 1, 2, 3].map((index) => (
              <CostumeTileSkeleton key={index} />
            ))}
          </div>
        ) : page.error ? (
          <LoadFailure
            message={page.error}
            onRetry={() => {
              setSaved(null);
              setAttempt((count) => count + 1);
            }}
          />
        ) : costumes.length ? (
          <CostumeRack costumes={costumes} canSave />
        ) : (
          <EmptyState
            title="Nothing saved yet"
            action={
              <Link href="/" className={buttonVariants()}>
                Find a costume
              </Link>
            }
          >
            Tap the sparkle on a costume to keep it here.
          </EmptyState>
        )}
      </main>
    </>
  );
}
