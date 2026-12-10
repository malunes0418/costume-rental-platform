"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ConversationInbox } from "@/components/chat/ConversationInbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

function MessagesPageFallback() {
  return (
    <div className="min-h-screen account-page-shell">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 md:pt-8">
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
      router.replace("/login?next=/messages");
    }
  }, [isLoading, router, user]);

  if (isLoading) return <MessagesPageFallback />;
  if (!user) return null;

  return <ConversationInbox basePath="/messages" />;
}
