"use client";

import { useState } from "react";

import { RefundRow } from "@/components/admin/RefundRow";
import { TeamList } from "@/components/admin/TeamList";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { adminListRefunds } from "@/lib/admin";
import { queueCounts } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";

export default function TeamRefundsPage() {
  const { overview } = useTeam();
  const [view, setView] = useState<"attention" | "all">("attention");
  const list = useLoaded(view, () => adminListRefunds(view));

  return (
    <>
      <Stage
        tone="ink"
        title="Refunds"
        lead="Most send themselves. These are the ones that got stuck, or that a shop hasn't sent after three days."
      />
      <main className="shell shell-narrow pb-16 pt-4">
        <Tabs
          heading
          label="Refunds"
          value={view}
          onChange={setView}
          className="mb-5"
          options={[
            { value: "attention", label: "Needs us", count: overview ? queueCounts(overview).refunds : 0 },
            { value: "all", label: "All" }
          ]}
        />
        <TeamList list={list} rows={list.data ?? []} empty={view === "all" ? "No refunds yet." : "Every refund is moving."}>
          {(refund) => <RefundRow key={refund.id} refund={refund} onDone={list.reload} />}
        </TeamList>
      </main>
    </>
  );
}
