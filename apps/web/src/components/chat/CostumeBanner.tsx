"use client";

import Link from "next/link";

import { resolveApiAsset } from "@/lib/assets";
import type { ConversationCostumeSummary } from "@/lib/conversations";
import { cn } from "@/lib/utils";

export type CostumeBannerProps = {
  costume: ConversationCostumeSummary;
  compact?: boolean;
};

function CostumeThumb({ costume, compact }: { costume: ConversationCostumeSummary; compact?: boolean }) {
  const src = costume.primary_image ? resolveApiAsset(costume.primary_image) : "";
  const box = compact ? "size-9" : "size-11";

  if (src) {
    return <img src={src} alt="" className={cn(box, "shrink-0 rounded-lg object-cover")} />;
  }

  return (
    <span
      className={cn(
        box,
        "flex shrink-0 items-center justify-center rounded-lg bg-brand-coral-soft text-xs font-bold uppercase tracking-wider text-primary"
      )}
    >
      {costume.name.trim().charAt(0) || "C"}
    </span>
  );
}

const COSTUME_DETAIL_HREF = /^\/costumes\/\d+$/;

function costumeDetailHref(costume: ConversationCostumeSummary): string | null {
  if (costume.detail_url && COSTUME_DETAIL_HREF.test(costume.detail_url)) {
    return costume.detail_url;
  }
  if (costume.detail_url == null) return null;
  const built = `/costumes/${costume.id}`;
  return COSTUME_DETAIL_HREF.test(built) ? built : null;
}

export function CostumeBanner({ costume, compact = false }: CostumeBannerProps) {
  const detailUrl = costumeDetailHref(costume);
  const body = (
    <>
      <CostumeThumb costume={costume} compact={compact} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate font-medium text-foreground", compact ? "text-xs" : "text-sm")}>
          {costume.name}
        </span>
        <span className={cn("mt-0.5 block truncate text-muted-foreground", compact ? "text-[10px]" : "text-xs")}>
          {detailUrl ? costume.price_or_status : "Unavailable"}
        </span>
      </span>
    </>
  );

  if (!detailUrl) {
    return (
      <div
        data-testid="costume-banner"
        aria-disabled="true"
        className={cn(
          "flex items-center gap-3 border-b border-border bg-muted/30 text-muted-foreground",
          compact ? "px-3 py-2" : "px-4 py-2.5"
        )}
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={detailUrl}
      data-testid="costume-banner"
      aria-label={costume.name}
      className={cn(
        "flex items-center gap-3 border-b border-border bg-brand-coral-soft/35 transition-colors hover:bg-brand-coral-soft/55",
        compact ? "px-3 py-2" : "px-4 py-2.5"
      )}
    >
      {body}
    </Link>
  );
}
