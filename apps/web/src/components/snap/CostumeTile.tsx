import Link from "next/link";
import type { CSSProperties } from "react";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { SaveButton } from "@/components/snap/SaveButton";
import type { Costume } from "@/lib/costumes";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { calculateCostumePrice } from "@/lib/pricing";
import { shopName } from "@/lib/shop";
import { cn } from "@/lib/utils";

type CostumeTileProps = {
  costume: Costume;
  /** Carries the chosen day to the costume page. */
  wearDate?: string | null;
  big?: boolean;
  booked?: boolean;
  canSave?: boolean;
  eager?: boolean;
  /** Place in a batch that has just arrived, so tiles come in reading order. */
  deal?: number;
  className?: string;
};

export function costumeHref(id: number, wearDate?: string | null) {
  return wearDate ? `/costumes/${id}?wear=${wearDate}` : `/costumes/${id}`;
}

export function CostumeTile({
  costume,
  wearDate,
  big = false,
  booked = false,
  canSave = true,
  eager = false,
  deal,
  className
}: CostumeTileProps) {
  const shop = shopName(costume);
  const facts = [costume.size ? `Size ${costume.size}` : null, shop].filter(Boolean).join(", ");

  return (
    <article
      className={cn("group relative min-w-0", big && "rack-big", deal !== undefined && "deal", className)}
      style={deal === undefined ? undefined : ({ "--deal": deal } as CSSProperties)}
    >
      <Link
        href={costumeHref(costume.id, wearDate)}
        className="flex h-full flex-col no-underline focus-visible:rounded-xl"
      >
        <CostumePhoto
          photo={mainPhoto(costume)}
          alt={`${costume.name} costume`}
          faded={booked}
          eager={eager}
          className={cn("rack-photo", canSave && "bite")}
        />
        <span className={cn("font-display pt-2.5 leading-[1.1]", big ? "text-xl min-[1100px]:text-[34px]" : "text-xl")}>
          {costume.name}
        </span>
        <span className="truncate pt-1 text-[15px] text-muted-foreground">{facts}</span>
        <span className="text-[15px]">
          {booked ? (
            <>
              <strong>Booked</strong> that day
            </>
          ) : (
            <>
              <strong>{formatPeso(calculateCostumePrice(costume, 3).subtotal)}</strong> for 3 days
            </>
          )}
        </span>
      </Link>
      {canSave ? (
        <SaveButton costumeId={costume.id} name={costume.name} className="absolute -right-[5px] -top-[5px]" />
      ) : null}
    </article>
  );
}

export function CostumeTileSkeleton({ big = false }: { big?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("flex h-full flex-col", big && "rack-big")}>
      <span className="rack-photo block aspect-[4/5] animate-pulse rounded-xl bg-tile" />
      <span className="mt-3 block h-5 w-3/4 animate-pulse rounded-full bg-tile" />
      <span className="mb-6 mt-2 block h-4 w-1/2 animate-pulse rounded-full bg-tile" />
    </div>
  );
}
