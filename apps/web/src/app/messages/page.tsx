"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { AccountShell } from "@/components/account/AccountShell";
import { ConversationInbox } from "@/components/chat/ConversationInbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

function MessagesPageFallback() {
  return (
    <div className="min-h-screen account-page-shell">
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-10">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="mt-4 h-10 w-56" />
        <Skeleton className="mt-3 h-4 w-full max-w-md" />
        <Skeleton className="mt-10 h-[70vh] w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [isLoading, router, user]);

  if (isLoading) return <MessagesPageFallback />;
  if (!user) return null;

  return (
    <AccountShell title="Messages" description="Conversations with shops and renters.">
      <ConversationInbox basePath="/messages" />
    </AccountShell>
  );
}
