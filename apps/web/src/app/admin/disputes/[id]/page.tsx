"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import { DecisionPanel } from "@/components/admin/DecisionPanel";
import { SnapCompare } from "@/components/admin/SnapCompare";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { DisputeThread } from "@/components/snap/DisputeThread";
import { Stage } from "@/components/snap/Stage";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetDispute, adminReplyToDispute, adminSetDisputeStatus } from "@/lib/admin";
import { isOpenDispute, type DisputeStatus } from "@/lib/disputes";
import { disputeLabel } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

export default function TeamDisputePage() {
  const { id } = useParams<{ id: string }>();
  const { run } = useTeam();
  const loaded = useLoaded(id, () => adminGetDispute(Number(id)));
  const dispute = loaded.data;

  if (!dispute) {
    return (
      <>
        <Stage tone="ink" title={loaded.failed ? "Dispute" : "\u00a0"} />
        <main aria-busy={loaded.loading} className="shell shell-narrow pb-16 pt-5">
          {loaded.failed ? (
            <LoadFailure message="It may not exist, or the connection dropped." onRetry={loaded.reload} />
          ) : (
            <Skeleton className="h-72 rounded-3xl" />
          )}
        </main>
      </>
    );
  }

  const open = isOpenDispute(dispute);
  const renter = dispute.renter.name ?? "The renter";
  const shop = dispute.shop.name ?? "The shop";
  const when = dispute.created_at ? ` on ${wordyDay(manilaDayOf(dispute.created_at))}` : "";
  const opened =
    dispute.opened_by === "SHOP"
      ? `${shop} opened this against ${renter}${when}.`
      : dispute.opened_by === "RENTER"
        ? `${renter} opened this against ${shop}${when}.`
        : `The team opened this for ${renter} and ${shop}${when}.`;

  async function move(status: DisputeStatus, done: string) {
    if (await run(() => adminSetDisputeStatus(dispute!.id, status), done)) loaded.reload();
  }

  return (
    <>
      <Stage tone="ink" title={dispute.subject} lead={`${dispute.costume?.name ?? "Costume"}. ${opened}`} />
      <main className="shell shell-narrow grid grid-cols-1 gap-10 pb-16 pt-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-12">
        <SnapCompare dispute={dispute} />
        <div className="grid min-w-0 grid-cols-1 gap-8">
          <DisputeThread
            dispute={dispute}
            viewer="SNAPCOS"
            title={open ? "What they say" : disputeLabel(dispute.status).label}
            onReply={async (message, teamOnly) => {
              await adminReplyToDispute(dispute.id, message, teamOnly);
              toast(teamOnly ? "Saved for the team." : "Sent to both of them.");
              loaded.reload();
            }}
          />
          {open ? <DecisionPanel dispute={dispute} onDecided={loaded.reload} /> : null}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={`/admin/reservations/${dispute.reservation_id}`} className="text-link">
              See the whole booking
            </Link>
            {dispute.status === "OPEN" ? (
              <button
                type="button"
                className="text-link border-0 bg-transparent"
                onClick={() => void move("IN_REVIEW", "Marked as being checked.")}
              >
                Say we&apos;re checking it
              </button>
            ) : null}
            {open ? (
              <ConfirmButton
                className="text-link border-0 bg-transparent"
                title="Close it without deciding?"
                description="No money moves. The booking carries on as if nothing was reported."
                confirmLabel="Close it"
                onConfirm={() => void move("CLOSED", "Closed.")}
              >
                Close it without deciding
              </ConfirmButton>
            ) : null}
            {dispute.status === "CLOSED" ? (
              <button
                type="button"
                className="text-link border-0 bg-transparent"
                onClick={() => void move("OPEN", "Open again.")}
              >
                Open it again
              </button>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
