"use client";

import { usePathname } from "next/navigation";

import { SnapHand } from "@/components/snap/art";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";

/** What a page turns into when it crashes. */
export function BrokenPage() {
  const pathname = usePathname();
  const team = /^\/admin(\/|$)/.test(pathname);
  const shop = /^\/vendor(\/|$)/.test(pathname) && pathname !== "/vendor/apply";
  const home = team ? "/admin" : shop ? "/vendor" : "/";
  const tone = team || shop ? "ink" : "coral";

  return (
    <main role="alert">
      <Stage
        tone={tone}
        title="That page tripped"
        lead="It's on our side, not yours. Anything you already saved is safe."
        aside={<SnapHand className={tone === "ink" ? "-mb-8 hidden h-72 text-coral sm:block" : "-mb-8 hidden h-72 text-ink sm:block"} />}
      >
        <Button variant={tone === "ink" ? "default" : "ink"} size="lg" onClick={() => window.location.reload()}>
          Try again
        </Button>
        {/* A full load, so whatever broke doesn't come along. */}
        <a href={home} className={buttonVariants({ variant: tone === "ink" ? "secondary" : "paper", size: "lg" })}>
          {tone === "ink" ? "Back to the start" : "Go home"}
        </a>
      </Stage>
    </main>
  );
}
