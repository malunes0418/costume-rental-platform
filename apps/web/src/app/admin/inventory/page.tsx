"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { COSTUME_MOVES, CostumeRow } from "@/components/admin/CostumeRow";
import { NewReportDialog, ReportRow } from "@/components/admin/ReportRow";
import { Pager, TeamList } from "@/components/admin/TeamList";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { adminListCostumes, adminListReports, adminSetCostumeStatuses } from "@/lib/admin";
import { countWord } from "@/lib/cart";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { useSettled } from "@/lib/useSettled";
import type { ListingStatus } from "@/lib/vendor";

type View = "" | ListingStatus | "reports";
const PAGE = 20;
const SORTS = [
  { value: "", label: "Newest first" },
  { value: "created_asc", label: "Oldest first" },
  { value: "name_asc", label: "A to Z" },
  { value: "stock_desc", label: "Most in stock" }
];

function Reports({ term }: { term: string }) {
  const [page, setPage] = useState(1);
  const list = useLoaded(`${term}|${page}`, () => adminListReports({ q: term, page, pageSize: PAGE }));
  const [writing, setWriting] = useState(false);
  return (
    <>
      <TeamList list={list} rows={list.data?.data ?? []} empty="No open reports.">
        {(report) => <ReportRow key={report.id} report={report} onDone={list.reload} />}
      </TeamList>
      <Pager page={page} pageSize={PAGE} total={list.data?.total ?? 0} onPage={setPage} />
      <Button variant="secondary" className="mt-6" onClick={() => setWriting(true)}>
        Write a report
      </Button>
      {writing ? <NewReportDialog onDone={list.reload} onClose={() => setWriting(false)} /> : null}
    </>
  );
}

function Costumes({ term, status, sort }: { term: string; status: ListingStatus | ""; sort: string }) {
  const { run } = useTeam();
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<number[]>([]);
  const list = useLoaded(String(page), () => adminListCostumes({ q: term, status, sort, page, pageSize: PAGE }));
  const many = countWord(picked.length, "costume", "costumes").toLowerCase();

  async function moveAll(next: keyof typeof COSTUME_MOVES) {
    if (await run(() => adminSetCostumeStatuses(picked, next), `Changed ${many}.`)) {
      setPicked([]);
      list.reload();
    }
  }

  return (
    <>
      {picked.length ? (
        <div className="sticky top-3 z-20 mb-4 flex flex-wrap items-center gap-2.5 rounded-3xl bg-ink px-5 py-3.5 text-white">
          <strong className="mr-auto">{countWord(picked.length, "costume", "costumes")} picked</strong>
          {(["ACTIVE", "FLAGGED", "HIDDEN"] as const).map((next) => (
            <ConfirmButton
              key={next}
              variant={next === "HIDDEN" ? "default" : "paper"}
              size="sm"
              title={`${COSTUME_MOVES[next].label}?`}
              description={`This changes ${many} at once.`}
              confirmLabel="Yes, all of them"
              onConfirm={() => void moveAll(next)}
            >
              {COSTUME_MOVES[next].label}
            </ConfirmButton>
          ))}
          <Button variant="link" size="sm" onClick={() => setPicked([])}>
            Never mind
          </Button>
        </div>
      ) : null}
      <TeamList list={list} rows={list.data?.data ?? []} empty={term ? "No costume like that." : "No costumes here."}>
        {(costume) => (
          <CostumeRow
            key={costume.id}
            costume={costume}
            onDone={list.reload}
            picked={picked.includes(costume.id)}
            onPick={(on) => setPicked((ids) => (on ? [...ids, costume.id] : ids.filter((id) => id !== costume.id)))}
          />
        )}
      </TeamList>
      <Pager
        page={page}
        pageSize={PAGE}
        total={list.data?.total ?? 0}
        onPage={(next) => {
          setPicked([]);
          setPage(next);
        }}
      />
    </>
  );
}

function TeamCostumes() {
  const { overview } = useTeam();
  const wanted = useSearchParams().get("view");
  const [view, setView] = useState<View>(wanted === "reports" ? "reports" : "");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");
  const term = useSettled(search.trim());

  return (
    <>
      <Tabs
        heading
        label="Costumes"
        value={view}
        onChange={setView}
        options={[
          { value: "", label: "All" },
          { value: "FLAGGED", label: "Being checked", count: overview?.queues.flaggedCostumes },
          { value: "reports", label: "Reports", count: overview?.queues.openReports },
          { value: "ACTIVE", label: "On the rack" },
          { value: "DRAFT", label: "Not listed" },
          { value: "HIDDEN", label: "Taken down" }
        ]}
      />
      <div className="my-5 flex flex-wrap gap-3">
        <Input
          type="search"
          aria-label={view === "reports" ? "Find a report" : "Find a costume"}
          placeholder={view === "reports" ? "Find a report" : "Name, kind or show"}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full sm:w-80"
        />
        {view === "reports" ? null : (
          <select
            aria-label="Order"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="min-h-14 rounded-2xl border-0 border-r-[14px] border-transparent bg-tile pl-[18px] font-semibold"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {view === "reports" ? (
        <Reports key={term} term={term} />
      ) : (
        <Costumes key={`${view}|${sort}|${term}`} term={term} status={view} sort={sort} />
      )}
    </>
  );
}

export default function TeamCostumesPage() {
  return (
    <>
      <Stage tone="ink" title="Costumes" />
      <main className="shell shell-narrow pb-16 pt-4">
        <Suspense>
          <TeamCostumes />
        </Suspense>
      </main>
    </>
  );
}
