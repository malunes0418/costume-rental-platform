"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type PageStageProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Route entrance for every page.
 * The stage stays mounted inside a layout so sidebars are not remounted.
 * New page content picks up the rise from CSS. The house light is replayed
 * by toggling `is-lit`, which does not restart content motion.
 */
export function PageStage({ children, className }: PageStageProps) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const seenPath = useRef(pathname);

  useEffect(() => {
    if (seenPath.current === pathname) return;
    seenPath.current = pathname;

    const node = ref.current;
    if (!node) return;

    node.classList.remove("is-lit");
    void node.offsetWidth;
    node.classList.add("is-lit");
  }, [pathname]);

  return (
    <div ref={ref} data-page-stage="" className={cn("page-stage is-lit", className)}>
      {children}
    </div>
  );
}
