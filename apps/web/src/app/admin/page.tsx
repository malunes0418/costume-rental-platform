"use client";

import Link from "next/link";
import { useState } from "react";

import { CostumeRow } from "@/components/admin/CostumeRow";
import { DisputeRow } from "@/components/admin/DisputeRow";
import { BalanceRow, PayoutRow } from "@/components/admin/PayoutRow";
import { RefundRow } from "@/components/admin/RefundRow";
import { ReportRow } from "@/components/admin/ReportRow";
import { ShopRow } from "@/components/admin/ShopRow";
import { TeamList } from "@/components/admin/TeamList";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Stage } from "@/components/snap/Stage";
import { Skeleton } from "@/components/ui/skeleton";
import {
  adminListBalances,
  adminListCostumes,
  adminListDisputes,
  adminListPayouts,
  adminListRefunds,
  adminListReports,
  adminListWaitingShops
} from "@/lib/admin";
import { countWord } from "@/lib/cart";
import { queueCounts, type QueueKey } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { cn } from "@/lib/utils";

const QUEUES: { key: QueueKey; label: string; all: { href: string; label: string } }[] = [
  { key: "shops", label: "New shops", all: { href: "/admin/vendors", label: "All shops" } },
  { key: "costumes", label: "Flagged costumes", all: { href: "/admin/inventory", label: "All costumes" } },
  { key: "disputes", label: "Disputes", all: { href: "/admin/disputes", label: "All disputes" } },
  { key: "refunds", label: "Refunds", all: { href: "/admin/refunds", label: "All refunds" } },
  { key: "payouts", label: "Payouts to send", all: { href: "/admin/payouts", label: "All payouts" } }
];

const EMPTY = "Nothing waiting here.";

function WaitingShops() {
  const list = useLoaded("shops", adminListWaitingShops);
  return (
    <TeamList list={list} rows={list.data ?? []} empty={EMPTY}>
      {(shop) => <ShopRow key={shop.id} shop={shop} onDone={list.reload} />}
    </TeamList>
  );
}

function WaitingCostumes() {
  const list = useLoaded("costumes", async () => {
    const [costumes, reports] = await Promise.all([
      adminListCostumes({ status: "FLAGGED", pageSize: 50 }),
      adminListReports({ pageSize: 50 })
    ]);
    return [
      ...reports.data.map((report) => ({ kind: "report" as const, report })),
      ...costumes.data.map((costume) => ({ kind: "costume" as const, costume }))
    ];
  });
  return (
    <TeamList list={list} rows={list.data ?? []} empty={EMPTY}>
      {(row) =>
        row.kind === "report" ? (
          <ReportRow key={`report-${row.report.id}`} report={row.report} onDone={list.reload} />
        ) : (
          <CostumeRow key={row.costume.id} costume={row.costume} onDone={list.reload} />
        )
      }
    </TeamList>
  );
}

function WaitingDisputes() {
  const list = useLoaded("disputes", () => adminListDisputes({ pageSize: 50 }));
  return (
    <TeamList list={list} rows={list.data?.data ?? []} empty={EMPTY}>
      {(dispute) => <DisputeRow key={dispute.id} dispute={dispute} />}
    </TeamList>
  );
}

function WaitingRefunds() {
  const list = useLoaded("refunds", () => adminListRefunds("attention"));
  return (
    <TeamList list={list} rows={list.data ?? []} empty={EMPTY}>
      {(refund) => <RefundRow key={refund.id} refund={refund} onDone={list.reload} />}
    </TeamList>
  );
}

function WaitingPayouts() {
  const list = useLoaded("payouts", async () => {
    const [payouts, balances] = await Promise.all([
      adminListPayouts({ status: "PENDING", pageSize: 50 }),
      adminListBalances({ owed: true, pageSize: 50 })
    ]);
    return [
      ...payouts.data.map((payout) => ({ kind: "payout" as const, payout })),
      ...balances.data.map((balance) => ({ kind: "balance" as const, balance }))
    ];
  });
  return (
    <TeamList list={list} rows={list.data ?? []} empty={EMPTY}>
      {(row) =>
        row.kind === "payout" ? (
          <PayoutRow key={`payout-${row.payout.id}`} payout={row.payout} onDone={list.reload} />
        ) : (
          <BalanceRow key={row.balance.vendor_id} balance={row.balance} />
        )
      }
    </TeamList>
  );
}

const LISTS: Record<QueueKey, () => React.ReactNode> = {
  shops: WaitingShops,
  costumes: WaitingCostumes,
  disputes: WaitingDisputes,
  refunds: WaitingRefunds,
  payouts: WaitingPayouts
};

export default function WaitingPage() {
  const { overview, overviewFailed, refresh } = useTeam();
  const [picked, setPicked] = useState<QueueKey | null>(null);

  if (!overview) {
    return (
      <>
        <Stage tone="ink" title={overviewFailed ? "Waiting" : "\u00a0"} />
        <main aria-busy={!overviewFailed} className="shell shell-narrow pb-16 pt-4">
          {overviewFailed ? (
            <LoadFailure message="Check your connection and try again." onRetry={refresh} />
          ) : (
            <div className="grid gap-8 lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-12">
              <Skeleton className="h-[342px] rounded-3xl" />
              <Skeleton className="h-[342px] rounded-3xl" />
            </div>
          )}
        </main>
      </>
    );
  }

  const counts = queueCounts(overview);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const current = QUEUES.find(({ key }) => key === (picked ?? QUEUES.find((queue) => counts[queue.key])?.key)) ?? QUEUES[0];
  const List = LISTS[current.key];
  const { rentalsRunning, newBookings, newCostumes } = overview.week;
  const week: [number, string][] = [
    [rentalsRunning, rentalsRunning === 1 ? "rental running" : "rentals running"],
    [newBookings, newBookings === 1 ? "new booking" : "new bookings"],
    [newCostumes, newCostumes === 1 ? "new costume live" : "new costumes live"]
  ];

  return (
    <>
      <Stage
        tone="ink"
        live
        title={total ? `${countWord(total, "thing is", "things are")} waiting` : "Nothing is waiting"}
      />
      <main className="shell shell-narrow grid grid-cols-1 gap-8 pb-16 pt-4 lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-12">
        <div>
          <div role="group" aria-label="What's waiting" className="grid gap-2">
            {QUEUES.map(({ key, label }) => {
              const on = key === current.key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(key)}
                  className={cn(
                    "flex min-h-[52px] items-center justify-between gap-3 rounded-[20px] border-0 px-5 py-2 text-left text-[17px] font-bold lg:min-h-[62px]",
                    on ? "bg-ink text-white" : "bg-tile hover:bg-tile-hover"
                  )}
                >
                  {label}
                  <span
                    className={cn(
                      "grid h-9 min-w-9 place-items-center rounded-full px-2",
                      counts[key] ? "bg-gold text-ink" : "opacity-60"
                    )}
                  >
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>
          <section className="mt-8 hidden lg:block">
            <h2 className="m-0 text-2xl">This week</h2>
            <ul className="m-0 mt-1.5 grid list-none gap-1 p-0">
              {week.map(([count, words]) => (
                <li key={words}>
                  <strong>{count}</strong> {words}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className="min-w-0" aria-label={current.label}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 pb-3">
            <h2 className="m-0 text-[34px]">{current.label}</h2>
            <Link href={current.all.href} className="text-link">
              {current.all.label}
            </Link>
          </div>
          <List key={current.key} />
        </section>
      </main>
    </>
  );
}
