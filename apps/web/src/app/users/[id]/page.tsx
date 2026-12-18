"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExclamationTriangleIcon } from "@radix-ui/react-icons";

import { initialsFromName } from "@/components/chat/MessageAvatar";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { resolveApiAsset } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { sanitizeInternalNext } from "@/lib/authRedirects";
import {
  formatActivityStatus,
  getRenterPublicProfile,
  type RenterPublicProfile
} from "@/lib/conversations";
import { cn } from "@/lib/utils";

function loginNextHref(userId: number) {
  const next = sanitizeInternalNext(`/users/${userId}`, "/");
  return `/login?next=${encodeURIComponent(next)}`;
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
          <AlertTitle>Profile not found</AlertTitle>
          <AlertDescription>This renter doesn&apos;t have a public profile you can view.</AlertDescription>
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
    <div className="marketplace-shell flex flex-1 flex-col" role="status" aria-label="Loading profile">
      <div className="marketplace-content py-10">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 text-center">
          <Skeleton className="size-20 rounded-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function RenterPublicProfilePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [profile, setProfile] = useState<RenterPublicProfile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "notfound" | "error" | "signedout">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!Number.isFinite(id) || id <= 0) {
      setStatus("notfound");
      return;
    }

    if (!user) {
      setStatus("signedout");
      return;
    }

    let cancelled = false;
    setStatus("loading");
    getRenterPublicProfile(id)
      .then((next) => {
        if (cancelled) return;
        setProfile(next);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          setStatus("signedout");
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setStatus("notfound");
          return;
        }
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [id, isAuthLoading, reloadKey, router, user]);

  if (isAuthLoading || status === "loading") return <ProfileSkeleton />;

  if (status === "signedout") {
    return (
      <div className="marketplace-shell flex flex-1 flex-col">
        <div className="marketplace-content flex flex-col items-start gap-4 py-16">
          <h1 className="font-display text-3xl font-semibold text-foreground">Sign in to view this profile</h1>
          <p className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
            Renter profiles are visible after you log in.
          </p>
          <Link href={loginNextHref(id)} className={cn(buttonVariants(), "h-10")}>
            Log in
          </Link>
        </div>
      </div>
    );
  }
  if (status === "notfound") return <ProfileNotFound />;

  if (status === "error" || !profile) {
    return (
      <div className="marketplace-shell flex flex-1 flex-col">
        <div className="marketplace-content">
          <LoadFailure
            title="This profile did not load"
            message="Retry, or go back to the catalog."
            onRetry={() => setReloadKey((key) => key + 1)}
          />
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
            Back to marketplace
          </Link>
        </div>
      </div>
    );
  }

  const displayName = profile.name?.trim() || "Renter";
  const avatarSrc = profile.avatar_url ? resolveApiAsset(profile.avatar_url) : "";
  const showActivity = profile.is_online === true || (profile.last_active_at != null && profile.last_active_at !== "");

  return (
    <div className="marketplace-shell flex flex-1 flex-col">
      <div className="marketplace-content py-10">
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link href="/messages" className="text-sm text-muted-foreground hover:text-primary">
            Messages
          </Link>
        </nav>
        <div className="mx-auto flex max-w-lg flex-col items-start gap-5">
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
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
              {user?.id === id ? "Your public face" : "Public profile"}
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">{displayName}</h1>
            {showActivity ? <p className="text-sm text-muted-foreground">{formatActivityStatus(profile)}</p> : null}
          </div>
          <p className="max-w-[52ch] text-pretty text-sm leading-relaxed text-muted-foreground">
            {user?.id === id
              ? "This is what other people see. Reservation history and payments stay on your account."
              : "Reservation history, payments, and account settings stay private."}
          </p>
          {user?.id === id ? (
            <Link href="/account/settings" className={cn(buttonVariants(), "h-10")}>
              Account settings
            </Link>
          ) : (
            <Link href="/messages" className={cn(buttonVariants({ variant: "outline" }), "h-10")}>
              Back to messages
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
