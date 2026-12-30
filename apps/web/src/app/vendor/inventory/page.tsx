"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { StatusPill } from "@/components/snap/StatusPill";
import { Tabs } from "@/components/snap/Tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Label } from "@/lib/bookingStatus";
import { countWord } from "@/lib/cart";
import { snapsLeft } from "@/lib/listingDraft";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { calculateCostumePrice } from "@/lib/pricing";
import { useShop } from "@/lib/ShopContext";
import { publishVendorCostume, type VendorCostume } from "@/lib/vendor";

type View = "all" | "listed" | "saved" | "stopped";

const STATUS: Record<VendorCostume["status"], Label> = {
  ACTIVE: { label: "On the rack", tone: "good" },
  DRAFT: { label: "Only you see it", tone: "wait" },
  FLAGGED: { label: "Being checked", tone: "bad" },
  HIDDEN: { label: "Taken down", tone: "bad" }
};

const VIEWS: Record<Exclude<View, "all">, VendorCostume["status"][]> = {
  listed: ["ACTIVE"],
  saved: ["DRAFT"],
  stopped: ["FLAGGED", "HIDDEN"]
};

function CostumeCard({ costume }: { costume: VendorCostume }) {
  const { profile, refresh } = useShop();
  const [busy, setBusy] = useState(false);
  const left = snapsLeft(costume);
  const price = calculateCostumePrice(costume, 3).subtotal;
  const canList = costume.status === "DRAFT" && profile.canPublish && Boolean(costume.CostumeImages?.length);

  async function list() {
    setBusy(true);
    try {
      await publishVendorCostume(costume.id);
      toast(`${costume.name} is on the rack.`);
      await refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="relative flex min-w-0 flex-col">
      <CostumePhoto photo={mainPhoto(costume)} alt="" />
      <StatusPill tone={STATUS[costume.status].tone} className="absolute left-2.5 top-2.5">
        {STATUS[costume.status].label}
      </StatusPill>
      <h3 className="m-0 break-words pt-2.5 text-xl leading-[1.1]">
        <Link href={`/vendor/inventory/${costume.id}`} className="no-underline after:absolute after:inset-0 hover:underline">
          {costume.name}
        </Link>
      </h3>
      <p className="m-0 pt-1 text-[15px]">
        <strong>{formatPeso(price)}</strong> for 3 days
      </p>
      {left ? (
        <p className="m-0 text-[15px] text-muted-foreground">{left === 1 ? "1 more snap to take" : `${left} more snaps to take`}</p>
      ) : null}
      {canList ? (
        <Button size="sm" className="relative z-10 mt-2.5 justify-self-start self-start" disabled={busy} onClick={list}>
          {busy ? "Listing" : "List it"}
        </Button>
      ) : null}
    </article>
  );
}

export default function ShopCostumesPage() {
  const { costumes, profile } = useShop();
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const listed = costumes.filter((costume) => costume.status === "ACTIVE").length;
  const stopped = costumes.filter((costume) => VIEWS.stopped.includes(costume.status)).length;
  const term = search.trim().toLowerCase();
  const shown = costumes.filter(
    (costume) => (view === "all" || VIEWS[view].includes(costume.status)) && costume.name.toLowerCase().includes(term)
  );
  const noAccount = profile.blockingReasons.includes("PAYMENT_DETAILS_REQUIRED");

  return (
    <>
      <Stage
        tone="ink"
        title={listed ? `${countWord(listed, "costume", "costumes")} on the rack` : "Your costumes"}
        lead={
          profile.vendorStatus === "PENDING"
            ? "Get them ready now. You can list them once your shop is approved."
            : noAccount
              ? "Tell us where your money goes, then you can list them."
              : undefined
        }
      >
        <Link href="/vendor/inventory/new" className={buttonVariants({ size: "lg" })}>
          Add a costume
        </Link>
        {noAccount ? (
          <Link href="/vendor/settings" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            Add an account
          </Link>
        ) : null}
      </Stage>
      <main className="shell shell-narrow pb-16 pt-4">
        {costumes.length ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Tabs
                heading
                label="Costumes"
                value={view}
                onChange={setView}
                options={[
                  { value: "all", label: "All", count: costumes.length },
                  { value: "listed", label: "On the rack", count: listed },
                  { value: "saved", label: "Not listed", count: costumes.length - listed - stopped },
                  ...(stopped ? [{ value: "stopped" as const, label: "Taken down", count: stopped }] : [])
                ]}
              />
              {costumes.length > 8 ? (
                <Input
                  type="search"
                  aria-label="Find a costume"
                  placeholder="Find a costume"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full sm:w-64"
                />
              ) : null}
            </div>
            {shown.length ? (
              <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 pt-6 sm:grid-cols-3 lg:grid-cols-5">
                {shown.map((costume) => (
                  <CostumeCard key={costume.id} costume={costume} />
                ))}
              </div>
            ) : (
              <p className="m-0 py-10 text-lg">{term ? "Nothing by that name." : "Nothing here right now."}</p>
            )}
          </>
        ) : (
          <EmptyState title="Nothing on your rack yet">Four quick phone photos are enough to start.</EmptyState>
        )}
      </main>
    </>
  );
}
