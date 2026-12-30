"use client";

import { useState } from "react";

import { DisputeRow } from "@/components/admin/DisputeRow";
import { Pager, TeamList } from "@/components/admin/TeamList";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Input } from "@/components/ui/input";
import { adminListDisputes } from "@/lib/admin";
import { queueCounts } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { useSettled } from "@/lib/useSettled";

type View = "open" | "RESOLVED" | "ALL";
const PAGE = 20;

export default function TeamDisputesPage() {
  const { overview } = useTeam();
  const [view, setView] = useState<View>("open");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useSettled(search.trim());
  const list = useLoaded(`${view}|${term}|${page}`, () =>
    adminListDisputes({ status: view === "open" ? undefined : view, q: term, page, pageSize: PAGE })
  );

  return (
    <>
      <Stage tone="ink" title="Disputes" lead="Compare the four snaps, hear both sides, then decide where the money goes." />
      <main className="shell shell-narrow pb-16 pt-4">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <Tabs
            heading
            label="Disputes"
            value={view}
            onChange={(next) => {
              setView(next);
              setPage(1);
            }}
            options={[
              { value: "open", label: "Open", count: overview ? queueCounts(overview).disputes : 0 },
              { value: "RESOLVED", label: "Decided" },
              { value: "ALL", label: "All" }
            ]}
          />
          <Input
            type="search"
            aria-label="Find a dispute"
            placeholder="Find a dispute"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-72"
          />
        </div>
        <TeamList list={list} rows={list.data?.data ?? []} empty={term ? "No dispute like that." : "No disputes here."}>
          {(dispute) => <DisputeRow key={dispute.id} dispute={dispute} />}
        </TeamList>
        <Pager page={page} pageSize={PAGE} total={list.data?.total ?? 0} onPage={setPage} />
      </main>
    </>
  );
}
