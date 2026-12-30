import type { ReactNode } from "react";

import { SnapHand, Sparkle } from "@/components/snap/art";
import { cn } from "@/lib/utils";

/** An empty list still says what to do next. */
export function EmptyState({
  title,
  children,
  action,
  className
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-tile px-6 py-9 sm:px-9", className)}>
      <div className="relative z-10 max-w-[36rem] pr-[92px] sm:pr-24">
        <h2 className="m-0 text-[30px] leading-[1.05]">{title}</h2>
        {children ? <div className="mt-2.5 text-pretty text-[17px]">{children}</div> : null}
        {action ? <div className="mt-5 flex flex-wrap gap-3">{action}</div> : null}
      </div>
      <SnapHand className="absolute -bottom-10 right-3 h-52 text-ink sm:right-12" />
      <Sparkle className="absolute right-28 top-6 hidden size-10 text-gold sm:block sm:right-44" />
    </div>
  );
}
