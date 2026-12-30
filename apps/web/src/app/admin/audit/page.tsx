"use client";

import { useState } from "react";

import { Pager, TeamList } from "@/components/admin/TeamList";
import { TeamRow } from "@/components/admin/TeamRow";
import { Stage } from "@/components/snap/Stage";
import { Input } from "@/components/ui/input";
import { adminListAudit, type AdminAuditEntry } from "@/lib/admin";
import { auditTitle } from "@/lib/teamDesk";
import { useLoaded } from "@/lib/useLoaded";
import { useSettled } from "@/lib/useSettled";
import { snapTime } from "@/lib/wearDate";

const PAGE = 30;

function Changes({ entry }: { entry: AdminAuditEntry }) {
  const sides = [
    ["Before", entry.before_json],
    ["After", entry.after_json]
  ].filter(([, value]) => value) as [string, Record<string, unknown>][];
  if (!sides.length) return null;
  return (
    <details className="mt-1">
      <summary className="w-fit cursor-pointer font-bold">What changed</summary>
      <div className="grid gap-3 pt-2 sm:grid-cols-2">
        {sides.map(([title, value]) => (
          <div key={title} className="min-w-0">
            <strong>{title}</strong>
            <pre className="m-0 mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-tile p-3 text-sm">
              {JSON.stringify(value, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </details>
  );
}

export default function TeamAuditPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useSettled(search.trim());
  const list = useLoaded(`${term}|${page}`, () => adminListAudit({ q: term, page, pageSize: PAGE }));

  return (
    <>
      <Stage tone="ink" title="Audit" lead="Everything the team has changed, newest first." />
      <main className="shell shell-narrow pb-16 pt-5">
        <Input
          type="search"
          aria-label="Search the audit"
          placeholder="Refund, dispute, settings"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="mb-5 w-full sm:w-80"
        />
        <h2 className="sr-only">What happened</h2>
        <TeamList list={list} rows={list.data?.data ?? []} empty={term ? "Nothing like that." : "Nothing yet."}>
          {(entry) => (
            <TeamRow key={entry.id} title={auditTitle(entry)}>
              {entry.reason ? <p className="m-0">{entry.reason}</p> : null}
              <p className="m-0 text-muted-foreground">
                {[entry.actor?.name || entry.actor?.email || "Someone", snapTime(entry.created_at)].filter(Boolean).join(", ")}
              </p>
              <Changes entry={entry} />
            </TeamRow>
          )}
        </TeamList>
        <Pager page={page} pageSize={PAGE} total={list.data?.total ?? 0} onPage={setPage} />
      </main>
    </>
  );
}
