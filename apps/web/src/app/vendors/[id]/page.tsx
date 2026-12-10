"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ExclamationTriangleIcon, ImageIcon } from "@radix-ui/react-icons";

import { initialsFromName } from "@/components/chat/MessageAvatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { resolveApiAsset } from "@/lib/assets";
import {
  formatActivityStatus,
  getVendorPublicProfile,
  type ConversationCostumeSummary,
  type VendorPublicProfile
} from "@/lib/conversations";
import { cn } from "@/lib/utils";

const COSTUME_DETAIL_HREF = /^\/costumes\/\d+$/;

function costumeHref(costume: ConversationCostumeSummary): string {
  if (costume.detail_url && COSTUME_DETAIL_HREF.test(costume.detail_url)) {
    return costume.detail_url;
  }
  return `/costumes/${costume.id}`;
}

function VendorCostumeTile({ costume }: { costume: ConversationCostumeSummary }) {
  const href = costumeHref(costume);
  const src = costume.primary_image ? resolveApiAsset(costume.primary_image) : "";

  return (
    <article className="group flex flex-col">
      <Link href={href} className="flex flex-col" aria-label={costume.name}>
        <div className="costume-card-frame relative aspect-[3/4] w-full overflow-hidden bg-muted">
          {src ? (
            <img
              src={src}
              alt={costume.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground/20">
              <ImageIcon className="size-12" />
            </div>
          )}
        </div>
        <div className="mt-3 space-y-1">
          <p className="costume-card-price font-display text-lg text-primary">{costume.price_or_status}</p>
          <p className="line-clamp-2 font-display text-base leading-snug text-foreground transition-colors group-hover:text-primary">
            {costume.name}
          </p>
        </div>
      </Link>
    </article>
  );
}

function ProfileNotFound() {
  return (
    <div className="marketplace-shell flex flex-1 flex-col">
      <div className="marketplace-content">
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="transition-colors hover:text-primary">
                Home
              </Link>
            </li>
          </ol>
        </nav>
        <Alert className="rounded-xl">
          <ExclamationTriangleIcon className="h-4 w-4" />
          <AlertTitle>Vendor not found</AlertTitle>
          <AlertDescription>
            This house isn&apos;t on SnapCos, or it isn&apos;t public yet.
          </AlertDescription>
        </Alert>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>
          Back to marketplace
        </Link>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="marketplace-shell flex flex-1 flex-col" aria-hidden="true">
      <header className="relative overflow-hidden border-b border-border bg-card">
        <div className="pointer-events-none absolute inset-0 marketplace-hero-glow" />
        <div className="marketplace-content relative py-8 sm:py-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <Skeleton className="size-20 rounded-full md:size-24" />
            <div className="min-w-0 flex-1 space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-16 w-full max-w-xl" />
            </div>
          </div>
        </div>
      </header>
      <div className="marketplace-content">
        <div className="marketplace-card-grid grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 md:gap-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex flex-col">
              <Skeleton className="aspect-[3/4] w-full rounded-none" />
              <Skeleton className="mt-3 h-5 w-20" />
              <Skeleton className="mt-2 h-5 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function VendorPublicProfilePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [profile, setProfile] = useState<VendorPublicProfile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "notfound" | "error">("loading");

  useEffect(() => {
    if (!Number.isFinite(id) || id <= 0) {
      setStatus("notfound");
      return;
    }

    let cancelled = false;
    setStatus("loading");
    getVendorPublicProfile(id)
      .then((next) => {
        if (cancelled) return;
        setProfile(next);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 404) {
          setStatus("notfound");
          return;
        }
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === "loading") return <ProfileSkeleton />;
  if (status === "notfound") return <ProfileNotFound />;
  if (status === "error" || !profile) {
    return (
      <div className="marketplace-shell flex flex-1 flex-col">
        <div className="marketplace-content">
          <Alert variant="destructive" className="rounded-xl">
            <ExclamationTriangleIcon className="h-4 w-4" />
            <AlertTitle>Could not load profile</AlertTitle>
            <AlertDescription>Please try again in a moment.</AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  const displayName = profile.business_name?.trim() || profile.name?.trim() || "Vendor";
  const avatarSrc = profile.avatar_url ? resolveApiAsset(profile.avatar_url) : "";

  return (
    <div className="marketplace-shell flex flex-1 flex-col">
      <header className="relative overflow-hidden border-b border-border bg-card">
        <div className="pointer-events-none absolute inset-0 marketplace-hero-glow" aria-hidden="true" />
        <div className="marketplace-content relative py-8 sm:py-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <span className="relative inline-flex shrink-0">
              <Avatar className="size-20 border border-primary/20 bg-primary/10 md:size-24">
                {avatarSrc ? <AvatarImage src={avatarSrc} alt="" className="object-cover" /> : null}
                <AvatarFallback className="bg-primary/10 text-lg font-bold uppercase tracking-wider text-primary">
                  {initialsFromName(displayName)}
                </AvatarFallback>
              </Avatar>
              {profile.is_online ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 size-3.5 rounded-full bg-emerald-500 ring-2 ring-background"
                />
              ) : null}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">Vendor house</p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                {displayName}
              </h1>
              {profile.bio?.trim() ? (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{profile.bio.trim()}</p>
              ) : null}
              {profile.is_online ? (
                <p className="text-sm text-muted-foreground">{formatActivityStatus(profile)}</p>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <div className="marketplace-content">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Wardrobe</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">Available costumes</h2>
          </div>
          <p className="text-sm tabular-nums text-muted-foreground">
            {profile.costumes.length} {profile.costumes.length === 1 ? "look" : "looks"}
          </p>
        </div>

        {profile.costumes.length > 0 ? (
          <div className="marketplace-card-grid grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 md:gap-5">
            {profile.costumes.map((costume) => (
              <VendorCostumeTile key={costume.id} costume={costume} />
            ))}
          </div>
        ) : (
          <div className="panel-card flex flex-col items-center gap-3 px-8 py-16 text-center">
            <p className="font-display text-xl font-semibold text-foreground">No public listings yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              This house hasn&apos;t published costumes to the marketplace.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
