import Link from "next/link";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import type { ConversationCostumeSummary } from "@/lib/conversations";
import { cn } from "@/lib/utils";

const COSTUME_PAGE = /^\/costumes\/\d+$/;

/** What the chat is about. It sits on the near-black top of the conversation. */
export function CostumeBanner({ costume, compact = false }: { costume: ConversationCostumeSummary; compact?: boolean }) {
  const href = costume.detail_url && COSTUME_PAGE.test(costume.detail_url) ? costume.detail_url : null;
  const box = cn(
    "grid items-center gap-x-4 bg-ink-soft text-white no-underline",
    compact ? "grid-cols-[36px_minmax(0,1fr)_auto] px-3 py-2" : "grid-cols-[52px_minmax(0,1fr)_auto] px-3.5 py-2.5"
  );
  const body = (
    <>
      <CostumePhoto photo={{ image_url: costume.primary_image ?? "" }} alt="" className="rounded-lg" />
      <span className="min-w-0">
        <span className={cn("font-display block truncate", compact ? "text-lg" : "text-[23px] leading-tight")}>
          {costume.name}
        </span>
        <span className="block truncate text-[15px] text-on-ink">{href ? costume.price_or_status : "No longer listed"}</span>
      </span>
      {href ? <span className="font-bold underline underline-offset-4">See it</span> : null}
    </>
  );

  return href ? (
    <Link href={href} data-testid="costume-banner" aria-label={costume.name} className={box}>
      {body}
    </Link>
  ) : (
    <div data-testid="costume-banner" aria-disabled="true" className={box}>
      {body}
    </div>
  );
}
