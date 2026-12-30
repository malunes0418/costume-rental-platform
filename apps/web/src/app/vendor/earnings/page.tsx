"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { SnapHand } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { StatusPill } from "@/components/snap/StatusPill";
import { Tabs } from "@/components/snap/Tabs";
import { Button } from "@/components/ui/button";
import type { Label } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { shortName } from "@/lib/shopDesk";
import { getShopEarnings, type Earning, type EarningStatus, type ShopEarnings } from "@/lib/vendor";
import { chipDay, manilaDayOf } from "@/lib/wearDate";

type View = "all" | "ready" | "held" | "paid";

const STATUS: Record<EarningStatus, Label> = {
  AVAILABLE: { label: "Ready", tone: "wait" },
  PENDING: { label: "Held", tone: "quiet" },
  HELD: { label: "Held", tone: "quiet" },
  INCLUDED_IN_PAYOUT: { label: "On its way", tone: "wait" },
  PAID: { label: "Paid", tone: "good" },
  DIRECT: { label: "Paid to you", tone: "good" },
  VOID: { label: "Not counted", tone: "quiet" }
};

const VIEWS: Record<Exclude<View, "all">, EarningStatus[]> = {
  ready: ["AVAILABLE", "INCLUDED_IN_PAYOUT"],
  held: ["PENDING", "HELD"],
  paid: ["PAID", "DIRECT"]
};

const PAGE = 20;

function headline({ balances }: ShopEarnings) {
  if (balances.ready > 0) return { amount: balances.ready, rest: "is ready for you" };
  if (balances.on_the_way > 0) return { amount: balances.on_the_way, rest: "is on its way" };
  if (balances.paid_directly > 0 && !balances.paid) return { amount: balances.paid_directly, rest: "came straight to you" };
  return null;
}

function BalanceLine({ data, feePercent }: { data: ShopEarnings; feePercent: number }) {
  const { balances } = data;
  const lines = [
    balances.held > 0 ? `${formatPeso(balances.held)} is held while we look at a problem.` : null,
    balances.on_the_way > 0 && balances.ready > 0 ? `${formatPeso(balances.on_the_way)} is on its way to you.` : null,
    balances.paid > 0 ? `${formatPeso(balances.paid)} has been paid out so far.` : null,
    balances.paid_directly > 0 ? `Renters paid ${formatPeso(balances.paid_directly)} straight to you.` : null,
    balances.fee_owed > 0
      ? `SnapCos's ${feePercent}% on those rentals comes to ${formatPeso(balances.fee_owed)}. We only keep a note of it for now.`
      : null
  ].filter(Boolean);
  return lines.length ? <p className="m-0 max-w-[46em] text-lg font-medium">{lines.join(" ")}</p> : null;
}

function costumeCell(entry: Earning) {
  return (
    <span className="grid grid-cols-[46px_minmax(0,1fr)] items-center gap-3">
      <CostumePhoto photo={mainPhoto({ CostumeImages: entry.costume?.images })} alt="" className="rounded-lg" />
      <span className="min-w-0">
        <Link
          href={`/vendor/reservations/${entry.reservation_id}`}
          className="block truncate font-bold no-underline hover:underline"
        >
          {entry.costume?.name ?? "Costume"}
        </Link>
        <span className="text-muted-foreground">{shortName(entry.renter_name)}</span>
      </span>
    </span>
  );
}

const returnedOn = (entry: Earning) => (entry.returned_at ? chipDay(manilaDayOf(entry.returned_at)) : "");

/** What was added or taken besides the rental, in a few words. */
function besides(entry: Earning) {
  return [
    Number(entry.courier_amount) ? `${formatPeso(entry.courier_amount)} courier` : null,
    Number(entry.deposit_award) ? `${formatPeso(entry.deposit_award)} of the deposit` : null
  ].filter(Boolean);
}

function EarningsTable({ entries, feePercent }: { entries: Earning[]; feePercent: number }) {
  return (
    <>
      <table className="hidden w-full border-collapse text-left md:table">
        <thead>
          <tr className="border-b-2 border-ink text-[15px]">
            <th className="py-3 pr-4 font-bold">Costume</th>
            <th className="py-3 pr-4 font-bold">Returned</th>
            <th className="py-3 pr-4 text-right font-bold">Rental</th>
            <th className="py-3 pr-4 text-right font-bold">Extra fee</th>
            <th className="py-3 pr-4 text-right font-bold">SnapCos {feePercent}%</th>
            <th className="py-3 pr-6 text-right font-bold">You keep</th>
            <th className="py-3 font-bold">
              <span className="sr-only">Status</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-b border-line">
              <td className="max-w-[320px] py-3 pr-4">{costumeCell(entry)}</td>
              <td className="py-3 pr-4">{returnedOn(entry)}</td>
              <td className="py-3 pr-4 text-right">{formatPeso(entry.rental_amount)}</td>
              <td className="py-3 pr-4 text-right">{Number(entry.extras_amount) ? formatPeso(entry.extras_amount) : ""}</td>
              <td className="py-3 pr-4 text-right">{formatPeso(entry.fee_amount)}</td>
              <td className="py-3 pr-6 text-right">
                <strong className="text-lg">{formatPeso(entry.net_amount)}</strong>
                {besides(entry).length ? (
                  <span className="block text-sm text-muted-foreground">with {besides(entry).join(" and ")}</span>
                ) : null}
              </td>
              <td className="py-3">
                <StatusPill tone={STATUS[entry.status].tone}>{STATUS[entry.status].label}</StatusPill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="m-0 grid list-none gap-4 p-0 md:hidden">
        {entries.map((entry) => (
          <li key={entry.id} className="border-b border-line pb-4">
            <div className="flex items-center justify-between gap-3">
              {costumeCell(entry)}
              <strong className="text-xl">{formatPeso(entry.net_amount)}</strong>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <StatusPill tone={STATUS[entry.status].tone}>{STATUS[entry.status].label}</StatusPill>
              <span className="text-[15px] text-muted-foreground">
                {formatPeso(Number(entry.rental_amount) + Number(entry.extras_amount))} less {formatPeso(entry.fee_amount)}
                {besides(entry).length ? `, with ${besides(entry).join(" and ")}` : ""}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ShopEarningsPage() {
  const [data, setData] = useState<ShopEarnings | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>("all");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let cancelled = false;
    getShopEarnings()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (!data) {
    return (
      <>
        <Stage tone="ink" title={failed ? "Your earnings" : "\u00a0"} />
        <main className="shell shell-narrow pb-16 pt-5" aria-busy={!failed}>
          {failed ? (
            <LoadFailure
              message="We couldn't load your earnings."
              onRetry={() => {
                setFailed(false);
                setAttempt((count) => count + 1);
              }}
            />
          ) : (
            <div className="h-72 animate-pulse rounded-3xl bg-tile" />
          )}
        </main>
      </>
    );
  }

  const feePercent = Math.round(data.fee_rate * 1000) / 10;
  const top = headline(data);
  const direct = top?.amount === data.balances.paid_directly && !data.balances.ready;
  const count = (key: Exclude<View, "all">) => data.entries.filter((entry) => VIEWS[key].includes(entry.status)).length;
  const entries = view === "all" ? data.entries : data.entries.filter((entry) => VIEWS[view].includes(entry.status));
  const payouts = data.payouts.filter((payout) => payout.status === "PAID");

  return (
    <>
      <Stage
        tone="ink"
        title={
          top ? (
            <>
              <span className="text-gold">{formatPeso(top.amount)}</span> {top.rest}
            </>
          ) : (
            "Your earnings"
          )
        }
        lead={
          !top
            ? "Money shows up here as soon as a costume comes back fine."
            : direct
              ? "Renters pay you themselves, so there's nothing for us to send."
              : `SnapCos sends it to the account in your settings. We keep ${feePercent}% of each rental, and that's already taken out.`
        }
        aside={<SnapHand className="-mb-8 hidden h-60 text-coral lg:block" />}
      />
      <main className="shell shell-narrow grid grid-cols-1 gap-8 pb-16 pt-4">
        <BalanceLine data={data} feePercent={feePercent} />
        {data.entries.length ? (
          <section>
            <Tabs
              label="Earnings"
              value={view}
              onChange={(next) => {
                setView(next);
                setShown(PAGE);
              }}
              options={[
                { value: "all", label: "All" },
                { value: "ready", label: "Ready", count: count("ready") },
                { value: "held", label: "Held", count: count("held") },
                { value: "paid", label: "Paid", count: count("paid") }
              ]}
            />
            <div className="pt-4">
              {entries.length ? (
                <EarningsTable entries={entries.slice(0, shown)} feePercent={feePercent} />
              ) : (
                <p className="m-0 py-6 text-lg">Nothing here right now.</p>
              )}
              {entries.length > shown ? (
                <Button variant="secondary" className="mt-6" onClick={() => setShown((now) => now + PAGE)}>
                  Show more
                </Button>
              ) : null}
            </div>
          </section>
        ) : (
          <EmptyState title="No finished rentals yet">Check each costume when it comes back and mark it all good.</EmptyState>
        )}
        {payouts.length ? (
          <section>
            <h2 className="m-0 mb-3 text-[32px]">Sent to you</h2>
            <ul className="m-0 grid max-w-xl list-none p-0">
              {payouts.map((payout) => (
                <li key={payout.id} className="flex justify-between gap-4 border-b border-line py-3">
                  <span>{chipDay(manilaDayOf(payout.paid_at ?? payout.created_at))}</span>
                  <strong>{formatPeso(payout.amount)}</strong>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </>
  );
}
