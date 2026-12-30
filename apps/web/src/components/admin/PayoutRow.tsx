"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { TeamRow } from "@/components/admin/TeamRow";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { NoteDialog } from "@/components/snap/NoteDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  adminMarkPayoutFailed,
  adminMarkPayoutPaid,
  type AdminPayout,
  type AdminShopBalance
} from "@/lib/admin";
import type { Label } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { useTeam } from "@/lib/TeamContext";
import { PAYMENT_METHOD_TYPE_LABELS } from "@/lib/vendor";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

const LABELS: Record<AdminPayout["status"], Label> = {
  PENDING: { label: "Send it", tone: "act" },
  PAID: { label: "Sent", tone: "quiet" },
  FAILED: { label: "Didn't go through", tone: "bad" },
  CANCELLED: { label: "Cancelled", tone: "quiet" }
};

function shopOf(payout: AdminPayout) {
  return payout.vendor?.VendorProfile?.business_name || payout.vendor?.name || `Shop ${payout.vendor_id}`;
}

function accountOf({ payment_method_snapshot: account }: AdminPayout) {
  if (!account) return null;
  const kind = account.bank_name || (account.method_type ? PAYMENT_METHOD_TYPE_LABELS[account.method_type] : null);
  return [kind, account.account_number, account.account_name].filter(Boolean).join(", ");
}

/** A payout that has been made up, with the account to send it to. */
export function PayoutRow({ payout, showShop = true, onDone }: { payout: AdminPayout; showShop?: boolean; onDone: () => void }) {
  const { refresh } = useTeam();
  const [asking, setAsking] = useState<"sent" | "failed" | null>(null);
  const shop = shopOf(payout);
  const money = formatPeso(payout.amount);
  const account = accountOf(payout);
  const day = payout.paid_at ?? payout.created_at;

  return (
    <>
      <TeamRow
        title={showShop ? `${money} to ${shop}` : money}
        href={showShop ? `/admin/payouts/${payout.vendor_id}` : undefined}
        label={LABELS[payout.status]}
        actions={
          payout.status === "PENDING" ? (
            <>
              <Button variant="ink" onClick={() => setAsking("sent")}>
                I sent it
              </Button>
              <Button variant="secondary" onClick={() => setAsking("failed")}>
                It didn&apos;t go through
              </Button>
            </>
          ) : null
        }
      >
        {account ? <p className="m-0">{account}</p> : null}
        <p className="m-0 text-muted-foreground">
          {[day ? wordyDay(manilaDayOf(day)) : null, payout.failure_reason, payout.notes].filter(Boolean).join(". ")}
        </p>
      </TeamRow>
      {asking === "sent" ? (
        <NoteDialog
          title={`Did you send ${money} to ${shop}?`}
          description={account ? `To ${account}.` : "Check the account first."}
          label="Reference or note"
          placeholder="GCash reference 1234 567 890"
          submit="Yes, I sent it"
          optional
          onClose={() => setAsking(null)}
          onSubmit={async (note) => {
            await adminMarkPayoutPaid(payout.id, note || undefined);
            toast(`${money} marked as sent.`);
            refresh();
            onDone();
          }}
        />
      ) : null}
      {asking === "failed" ? (
        <NoteDialog
          title="What went wrong?"
          description={`The ${money} goes back to what ${shop} is owed, so you can try again.`}
          label="What happened?"
          placeholder="The account number doesn't exist"
          submit="Put it back"
          onClose={() => setAsking(null)}
          onSubmit={async (note) => {
            await adminMarkPayoutFailed(payout.id, note);
            toast(`${money} is back in what ${shop} is owed.`);
            refresh();
            onDone();
          }}
        />
      ) : null}
    </>
  );
}

export function BalanceRow({ balance }: { balance: AdminShopBalance }) {
  const name = balance.business_name || balance.name || `Shop ${balance.vendor_id}`;
  const rest = [
    balance.pending_payout_balance ? `${formatPeso(balance.pending_payout_balance)} being sent` : null,
    balance.held_balance ? `${formatPeso(balance.held_balance)} on hold` : null,
    balance.paid_total ? `${formatPeso(balance.paid_total)} sent so far` : null
  ].filter(Boolean);
  const owed = balance.available_balance > 0;
  return (
    <TeamRow
      picture={<MessageAvatar name={name} size="lg" />}
      title={name}
      href={`/admin/payouts/${balance.vendor_id}`}
      actions={
        <Link href={`/admin/payouts/${balance.vendor_id}`} className={buttonVariants({ variant: owed ? "ink" : "secondary" })}>
          {owed ? `Pay ${formatPeso(balance.available_balance)}` : "Open"}
        </Link>
      }
    >
      <p className="m-0">{owed ? `${formatPeso(balance.available_balance)} ready to send` : "Nothing to send"}</p>
      {rest.length ? <p className="m-0 text-muted-foreground">{rest.join(", ")}</p> : null}
    </TeamRow>
  );
}
