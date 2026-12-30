"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { PayoutRow } from "@/components/admin/PayoutRow";
import { TeamRow } from "@/components/admin/TeamRow";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Choices } from "@/components/snap/Choices";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { Stage } from "@/components/snap/Stage";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminCreatePayout, adminGetShopMoney, adminHoldEarning, type AdminShopMoney } from "@/lib/admin";
import type { Label } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { PAYMENT_METHOD_TYPE_LABELS, type EarningStatus } from "@/lib/vendor";

const LABELS: Record<EarningStatus, Label> = {
  PENDING: { label: "Not finished", tone: "quiet" },
  AVAILABLE: { label: "Ready", tone: "act" },
  HELD: { label: "On hold", tone: "wait" },
  INCLUDED_IN_PAYOUT: { label: "Being sent", tone: "wait" },
  PAID: { label: "Sent", tone: "quiet" },
  VOID: { label: "Cancelled", tone: "quiet" },
  DIRECT: { label: "Paid to the shop directly", tone: "quiet" }
};

export default function TeamShopMoneyPage() {
  const { id } = useParams<{ id: string }>();
  const loaded = useLoaded(id, () => adminGetShopMoney(Number(id)));

  if (loaded.data) return <ShopMoney money={loaded.data} reload={loaded.reload} />;
  return (
    <>
      <Stage tone="ink" title={loaded.failed ? "Payouts" : "\u00a0"} />
      <main aria-busy={loaded.loading} className="shell shell-narrow pb-16 pt-5">
        {loaded.failed ? (
          <LoadFailure message="It may not be a shop, or the connection dropped." onRetry={loaded.reload} />
        ) : (
          <Skeleton className="h-72 rounded-3xl" />
        )}
      </main>
    </>
  );
}

function ShopMoney({ money, reload }: { money: AdminShopMoney; reload: () => void }) {
  const { run } = useTeam();
  const [busy, setBusy] = useState(false);
  const accounts = money.payment_methods;
  const [accountId, setAccountId] = useState(String(accounts[0]?.id ?? ""));
  const name = money.vendor.VendorProfile?.business_name || money.vendor.name || `Shop ${money.vendor.id}`;
  const { available_balance: ready, held_balance: held, pending_payout_balance: sending, paid_total: paid } = money.balances;
  const account = accounts.find((row) => String(row.id) === accountId);

  async function act(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    if (await run(work, done)) reload();
    setBusy(false);
  }

  return (
    <>
      <Stage tone="ink" title={name} lead={ready ? `${formatPeso(ready)} is ready to send.` : "Nothing to send right now."} />
      <main className="shell shell-narrow grid grid-cols-1 gap-10 pb-16 pt-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start lg:gap-12">
        <PayPanel title={ready ? `Pay ${formatPeso(ready)}` : "Their money"} className="lg:order-2 lg:sticky lg:top-5">
          <MoneyRows
            rows={[
              { label: "Ready", amount: ready || null, instead: "None" },
              { label: "Being sent", amount: sending || null, instead: "None" },
              { label: "On hold", amount: held || null, instead: "None" },
              { label: "Sent so far", amount: paid || null, instead: "None" }
            ]}
          />
          {ready && accounts.length > 1 ? (
            <Choices
              label="Send it to"
              onInk
              options={accounts.map((row) => ({ value: String(row.id), label: row.label || PAYMENT_METHOD_TYPE_LABELS[row.method_type] }))}
              value={accountId}
              onChange={setAccountId}
            />
          ) : null}
          {account ? (
            <p className="m-0 break-words text-on-ink">
              {account.bank_name || PAYMENT_METHOD_TYPE_LABELS[account.method_type]}
              <strong className="block text-lg text-white">{account.account_number}</strong>
              {account.account_name}
              {account.instructions ? <span className="block">{account.instructions}</span> : null}
            </p>
          ) : (
            <p className="m-0 text-on-ink">They haven&apos;t added an account yet.</p>
          )}
          {ready && account ? (
            <ConfirmButton
              variant="default"
              size="lg"
              disabled={busy}
              title={`Make up a ${formatPeso(ready)} payout?`}
              description="Send the money yourself, then come back and mark it as sent. Rentals with an open dispute are left out."
              confirmLabel="Make the payout"
              onConfirm={() =>
                void act(
                  () => adminCreatePayout({ vendor_id: Number(money.vendor.id), payment_method_id: account.id }),
                  "Payout made. Send it, then mark it as sent."
                )
              }
            >
              Make the payout
            </ConfirmButton>
          ) : null}
        </PayPanel>
        <div className="grid min-w-0 grid-cols-1 gap-10">
          {money.payouts.length ? (
            <section>
              <h2 className="m-0 mb-3 text-[30px]">Payouts</h2>
              <ul className="m-0 list-none p-0">
                {money.payouts.map((payout) => (
                  <PayoutRow key={payout.id} payout={{ ...payout, vendor: money.vendor }} showShop={false} onDone={reload} />
                ))}
              </ul>
            </section>
          ) : null}
          <section>
            <h2 className="m-0 mb-3 text-[30px]">Rentals</h2>
            {money.entries.length ? (
              <ul className="m-0 list-none p-0">
                {money.entries.map((entry) => {
                  const parts = [
                    `Rental ${formatPeso(Number(entry.rental_amount))}`,
                    Number(entry.extras_amount) ? `extra ${formatPeso(Number(entry.extras_amount))}` : null,
                    Number(entry.courier_amount) ? `courier ${formatPeso(Number(entry.courier_amount))}` : null,
                    Number(entry.deposit_award) ? `deposit ${formatPeso(Number(entry.deposit_award))}` : null,
                    `our ${Math.round(Number(entry.fee_rate) * 100)}% ${formatPeso(Number(entry.fee_amount))}`
                  ].filter(Boolean);
                  return (
                    <TeamRow
                      key={entry.id}
                      title={formatPeso(Number(entry.net_amount))}
                      label={LABELS[entry.status]}
                      actions={
                        entry.status === "AVAILABLE" || entry.status === "HELD" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              act(
                                () => adminHoldEarning(entry.id, entry.status === "AVAILABLE"),
                                entry.status === "AVAILABLE" ? "On hold." : "Ready to send again."
                              )
                            }
                          >
                            {entry.status === "AVAILABLE" ? "Hold it" : "Let it go"}
                          </Button>
                        ) : null
                      }
                    >
                      <p className="m-0">{parts.join(", ")}</p>
                      <Link href={`/admin/reservations/${entry.reservation_id}`} className="text-link">
                        Booking {entry.reservation_id}
                      </Link>
                    </TeamRow>
                  );
                })}
              </ul>
            ) : (
              <p className="m-0 border-t border-line py-6 text-lg">No finished rentals yet.</p>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
