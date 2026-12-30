"use client";

import { useState } from "react";

import { ShopRow } from "@/components/admin/ShopRow";
import { TeamList } from "@/components/admin/TeamList";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Input } from "@/components/ui/input";
import { adminListShops } from "@/lib/admin";
import { useLoaded } from "@/lib/useLoaded";
import type { VendorStatus } from "@/lib/vendor";

type View = Extract<VendorStatus, "PENDING" | "APPROVED" | "REJECTED">;

export default function TeamShopsPage() {
  const list = useLoaded("shops", adminListShops);
  const [picked, setPicked] = useState<View | null>(null);
  const [search, setSearch] = useState("");
  const shops = list.data ?? [];
  const count = (status: View) => shops.filter((shop) => shop.status === status).length;
  const view = picked ?? (list.data && !count("PENDING") ? "APPROVED" : "PENDING");
  const term = search.trim().toLowerCase();
  const rows = shops.filter(
    (shop) =>
      shop.status === view &&
      [shop.business_name, shop.User?.name, shop.User?.email].some((text) => text?.toLowerCase().includes(term))
  );

  return (
    <>
      <Stage tone="ink" title="Shops" />
      <main className="shell shell-narrow pb-16 pt-4">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <Tabs
            heading
            label="Shops"
            value={view}
            onChange={setPicked}
            options={[
              { value: "PENDING", label: "New", count: count("PENDING") },
              { value: "APPROVED", label: "Open", count: count("APPROVED") },
              { value: "REJECTED", label: "Turned down", count: count("REJECTED") }
            ]}
          />
          <Input
            type="search"
            aria-label="Find a shop"
            placeholder="Find a shop"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full sm:w-72"
          />
        </div>
        <TeamList list={list} rows={rows} empty={term ? "No shop by that name here." : view === "PENDING" ? "No new shops to check." : "None yet."}>
          {(shop) => <ShopRow key={shop.id} shop={shop} onDone={list.reload} />}
        </TeamList>
      </main>
    </>
  );
}
