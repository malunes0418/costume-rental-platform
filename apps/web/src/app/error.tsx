"use client";

import { useEffect } from "react";

import { BrokenPage } from "@/components/feedback/BrokenPage";

export default function PageError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return <BrokenPage />;
}
