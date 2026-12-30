"use client";

import { useState } from "react";

import { BalanceRow, PayoutRow } from "@/components/admin/PayoutRow";
import { Pager, TeamList } from "@/components/admin/TeamList";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Input } from "@/components/ui/input";
import { adminListBalances, adminListPayouts } from "@/lib/admin";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { useSettled } from "@/lib/useSettled";

type View = "owed" | "pending" | "shops" | "payouts";
const PAGE = 20;

function Balances({ owed, term }: { owed: boolean; term: string }) {
  const [page, setPage] = useState(1);
  const list = useLoaded(String(page), () => adminListBalances({ owed, q: term, page, pageSize: PAGE }));
  return (
    <>
      <TeamList
        list={list}
        rows={list.data?.data ?? []}
        empty={term ? "No shop by that name here." : owed ? "Every shop has its money." : "No shops yet."}
      >
        {(balance) => <BalanceRow key={balance.vendor_id} balance={balance} />}
      </TeamList>
      <Pager page={page} pageSize={PAGE} total={list.data?.total ?? 0} onPage={setPage} />
    </>
  );
}

function Payouts({ pending }: { pending: boolean }) {
  const [page, setPage] = useState(1);
  const list = useLoaded(String(page), () =>
    adminListPayouts({ status: pending ? "PENDING" : undefined, page, pageSize: PAGE })
  );
  return (
    <>
      <TeamList list={list} rows={list.data?.data ?? []} empty={pending ? "Nothing waiting to be sent." : "No payouts yet."}>
        {(payout) => <PayoutRow key={payout.id} payout={payout} onDone={list.reload} />}
      </TeamList>
      <Pager page={page} pageSize={PAGE} total={list.data?.total ?? 0} onPage={setPage} />
    </>
  );
}

export default function TeamPayoutsPage() {
  const { overview } = useTeam();
  const [view, setView] = useState<View>("owed");
  const [search, setSearch] = useState("");
  const term = useSettled(search.trim());
  const aboutShops = view === "owed" || view === "shops";

  return (
    <>
      <Stage
        tone="ink"
        title="Payouts"
        lead="Make up a payout from finished rentals, send it from your bank or wallet, then mark it as sent. Shops that take receipts are already paid."
      />
      <main className="shell shell-narrow pb-16 pt-4">
        <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_288px] lg:items-center">
          <Tabs
            heading
            label="Payouts"
            value={view}
            onChange={setView}
            options={[
              { value: "owed", label: "Shops to pay", count: overview?.queues.shopsToPay },
              { value: "pending", label: "Being sent", count: overview?.queues.pendingPayouts },
              { value: "shops", label: "All shops" },
              { value: "payouts", label: "All payouts" }
            ]}
          />
          {aboutShops ? (
            <Input
              type="search"
              aria-label="Find a shop"
              placeholder="Find a shop"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          ) : null}
        </div>
        {aboutShops ? (
          <Balances key={`${view}|${term}`} owed={view === "owed"} term={term} />
        ) : (
          <Payouts key={view} pending={view === "pending"} />
        )}
      </main>
    </>
  );
}
