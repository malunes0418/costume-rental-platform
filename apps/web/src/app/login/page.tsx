import type { Metadata } from "next";
import { Suspense } from "react";

import { SignInPage } from "@/components/shell/SignInPage";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-coral" />}>
      <SignInPage mode="login" />
    </Suspense>
  );
}
