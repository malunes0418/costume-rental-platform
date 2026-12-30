"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { TeamShell } from "@/components/admin/TeamShell";
import { useAuth } from "@/lib/auth";

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const away = isLoading ? null : !user ? `/login?next=${encodeURIComponent(pathname)}` : user.role === "ADMIN" ? null : "/";

  useEffect(() => {
    if (away) router.replace(away);
  }, [away, router]);

  if (!user || away) return <div className="min-h-dvh bg-ink" />;
  return <TeamShell>{children}</TeamShell>;
}
