"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { SnapHand } from "@/components/snap/art";
import { useAuth } from "@/lib/auth";
import { resolvePostLoginPath } from "@/lib/authRedirects";
import { rememberForGoogle, rememberedForGoogle } from "@/lib/googleReturn";

const FAILED = `/login?oauthError=${encodeURIComponent("Google didn't let you in. Try again, or use your email.")}`;

export default function OAuthCallbackPage() {
  const { refreshUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    refreshUser()
      .then((user) => {
        if (!user) {
          router.replace(FAILED);
          return;
        }
        router.replace(resolvePostLoginPath(user, rememberedForGoogle()));
        rememberForGoogle(null);
      })
      .catch(() => router.replace(FAILED));
  }, [refreshUser, router]);

  return (
    <main role="status" className="grid min-h-dvh place-content-center justify-items-center gap-6 bg-coral">
      <SnapHand className="h-64 origin-[15%_100%] animate-hand-snap" />
      <p className="font-display m-0 text-4xl">Letting you in</p>
    </main>
  );
}
