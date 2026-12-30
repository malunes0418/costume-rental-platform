"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { isTemporary } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatActivityStatus, getRenterPublicProfile, type RenterPublicProfile } from "@/lib/conversations";

/** Only people who have chatted with each other can open this. */
export default function PersonPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { user, isLoading } = useAuth();
  const [person, setPerson] = useState<{ id: number; profile: RenterPublicProfile | null; failed?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const viewerId = user?.id;

  useEffect(() => {
    if (!viewerId) return;
    let cancelled = false;
    getRenterPublicProfile(id)
      .then((profile) => {
        if (!cancelled) setPerson({ id, profile });
      })
      .catch((error: unknown) => {
        if (!cancelled) setPerson({ id, profile: null, failed: isTemporary(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [id, viewerId, attempt]);

  if (!user && !isLoading) return <LoginFirst title="Log in to see this" next={`/users/${id}`} />;

  const loaded = person?.id === id ? person : null;
  const profile = loaded?.profile;
  const mine = viewerId === id;

  if (loaded?.failed) {
    return (
      <>
        <Stage title="Profile" />
        <main className="shell shell-narrow pb-16 pt-5">
          <LoadFailure
            message="Check your connection and try again."
            onRetry={() => {
              setPerson(null);
              setAttempt((count) => count + 1);
            }}
          />
        </main>
      </>
    );
  }

  if (loaded && !profile) {
    return (
      <>
        <Stage title="Nobody here" />
        <main className="shell shell-narrow pb-16 pt-5">
          <EmptyState
            title="You can't see this person"
            action={
              <Link href="/" className={buttonVariants()}>
                Go home
              </Link>
            }
          >
            You can only see people you&apos;ve chatted with.
          </EmptyState>
        </main>
      </>
    );
  }

  const name = profile?.name?.trim() || "Renter";
  return (
    <>
      <Stage
        title={profile ? name : "\u00a0"}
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
        <Link href={mine ? "/account/settings" : "/messages"} className={buttonVariants({ variant: "ink" })}>
          {mine ? "Change your details" : "Back to messages"}
        </Link>
      </Stage>
      <main className="shell shell-narrow pb-16 pt-5">
        <p className="m-0 max-w-[36em]">
          {mine
            ? "This is all other people see. Your bookings, address and payments stay between you and the shop."
            : "Bookings, addresses and payments stay private."}
        </p>
      </main>
    </>
  );
}
