"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { CostumeRack } from "@/components/snap/CostumeRack";
import { CostumeTileSkeleton } from "@/components/snap/CostumeTile";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatActivityStatus, getVendorPublicProfile, type VendorPublicProfile } from "@/lib/conversations";
import { listCostumes, type Costume } from "@/lib/costumes";

type Shop = { id: number; profile: VendorPublicProfile | null; costumes: Costume[]; error: string | null };

async function loadShop(id: number): Promise<Shop> {
  const [profile, costumes] = await Promise.all([getVendorPublicProfile(id), listCostumes({ ownerId: id, pageSize: 100 })]);
  return { id, profile, costumes: costumes.data, error: null };
}

export default function ShopPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadShop(id)
      .then((next) => {
        if (!cancelled) setShop(next);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const missing = error instanceof ApiError && (error.status === 404 || /not found/i.test(error.message));
        setShop({ id, profile: null, costumes: [], error: missing ? null : "Check your connection and try again." });
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const page = shop?.id === id ? shop : null;

  if (page && !page.profile) {
    return (
      <>
        <Stage title={page.error ? "Shop" : "No shop here"} />
        <main className="shell shell-narrow pb-16 pt-5">
          {page.error ? (
            <LoadFailure
              message={page.error}
              onRetry={() => {
                setShop(null);
                setAttempt((count) => count + 1);
              }}
            />
          ) : (
            <EmptyState
              title="This shop isn't open"
              action={
                <Link href="/" className={buttonVariants()}>
                  See every costume
                </Link>
              }
            >
              It may have closed, or it hasn&apos;t opened yet.
            </EmptyState>
          )}
        </main>
      </>
    );
  }

  const profile = page?.profile;
  const name = profile?.business_name?.trim() || profile?.name?.trim() || "Shop";
  const mine = user?.id === id;

  return (
    <>
      <Stage
        title={profile ? name : "\u00a0"}
        lead={profile?.bio?.trim() || undefined}
        aside={
          profile ? (
            <div className="flex items-center gap-3 pb-2">
              <MessageAvatar name={name} avatarUrl={profile.avatar_url} isOnline={profile.is_online} size="lg" />
              {profile.is_online || profile.last_active_at ? (
                <span className="font-semibold">{formatActivityStatus(profile)}</span>
              ) : null}
            </div>
          ) : null
        }
      >
        {mine ? (
          <Link href="/vendor" className={buttonVariants({ variant: "ink" })}>
            Run your shop
          </Link>
        ) : null}
      </Stage>
      <main className="shell shell-narrow pb-16 pt-5">
        {!page ? (
          <div className="rack" aria-busy="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <CostumeTileSkeleton key={index} />
            ))}
          </div>
        ) : page.costumes.length ? (
          <>
            <h2 className="m-0 mb-4 text-[30px]">
              {page.costumes.length === 1 ? "One costume" : `${page.costumes.length} costumes`}
            </h2>
            <CostumeRack costumes={page.costumes} canSave={!mine} />
          </>
        ) : (
          <EmptyState
            title="Nothing on the rack yet"
            action={
              <Link href="/" className={buttonVariants()}>
                See every costume
              </Link>
            }
          >
            This shop hasn&apos;t listed a costume.
          </EmptyState>
        )}
      </main>
    </>
  );
}
