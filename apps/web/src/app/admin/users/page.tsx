"use client";

import { useState } from "react";

import { Pager, TeamList } from "@/components/admin/TeamList";
import { TeamRow } from "@/components/admin/TeamRow";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { adminListUsers, adminSetRole, type AdminUser } from "@/lib/admin";
import { useAuth } from "@/lib/auth";
import type { Label } from "@/lib/bookingStatus";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

const PAGE = 30;

/** Quiet, because it is rarely the reason to be here. On a phone it lines up under the name. */
const ACTION = "max-sm:ml-[60px]";

type Kind = "team" | "shop" | "renter";

const LABELS: Record<Kind, Label> = {
  team: { label: "Team", tone: "good" },
  shop: { label: "Shop", tone: "wait" },
  renter: { label: "Renter", tone: "quiet" }
};

function kindOf(person: AdminUser): Kind {
  if (person.role === "ADMIN") return "team";
  return person.vendor_status === "APPROVED" ? "shop" : "renter";
}

export default function TeamUsersPage() {
  const { user } = useAuth();
  const { run } = useTeam();
  const list = useLoaded("users", adminListUsers);
  const [view, setView] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = search.trim().toLowerCase();
  const people = list.data ?? [];
  const count = (kind: Kind) => people.filter((person) => kindOf(person) === kind).length;
  const found = people.filter(
    (person) =>
      (view === "all" || kindOf(person) === view) &&
      [person.name, person.email].some((text) => text?.toLowerCase().includes(term))
  );

  async function setRole(person: AdminUser, role: "USER" | "ADMIN") {
    const name = person.name || person.email || "They";
    const done = role === "ADMIN" ? `${name} is on the team.` : `${name} is off the team.`;
    if (await run(() => adminSetRole(person.id, role), done)) list.reload();
  }

  return (
    <>
      <Stage tone="ink" title="Users" lead={list.data ? `${list.data.length} people have an account.` : undefined} />
      <main className="shell shell-narrow pb-16 pt-4">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <Tabs
            heading
            label="People"
            value={view}
            onChange={(next) => {
              setView(next);
              setPage(1);
            }}
            options={[
              { value: "all", label: "Everyone" },
              { value: "team", label: "Team", count: count("team") },
              { value: "shop", label: "Shops", count: count("shop") },
              { value: "renter", label: "Renters", count: count("renter") }
            ]}
          />
          <Input
            type="search"
            aria-label="Find a person"
            placeholder="Name or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-72"
          />
        </div>
        <TeamList list={list} rows={found.slice((page - 1) * PAGE, page * PAGE)} empty={term ? "Nobody by that name here." : "Nobody here yet."}>
          {(person) => {
            const name = person.name || person.email || `User ${person.id}`;
            const onTeam = person.role === "ADMIN";
            return (
              <TeamRow
                key={person.id}
                picture={<MessageAvatar name={name} avatarUrl={person.avatar_url} />}
                title={name}
                href={person.vendor_status === "APPROVED" ? `/vendors/${person.id}` : undefined}
                label={LABELS[kindOf(person)]}
                className="gap-y-0 py-3"
                actions={
                  Number(person.id) === Number(user?.id) ? (
                    <span className="text-muted-foreground">You</span>
                  ) : onTeam ? (
                    <ConfirmButton
                      variant="link"
                      size="sm"
                      className={ACTION}
                      title={`Take ${name} off the team?`}
                      description="They keep their account but can't open these pages any more."
                      confirmLabel="Take them off"
                      destructive
                      onConfirm={() => void setRole(person, "USER")}
                    >
                      Take off the team
                    </ConfirmButton>
                  ) : (
                    <ConfirmButton
                      variant="link"
                      size="sm"
                      className={ACTION}
                      title={`Add ${name} to the team?`}
                      description="They can see every booking, ID and payment, and move money. Only add people who work with you."
                      confirmLabel="Add them"
                      onConfirm={() => void setRole(person, "ADMIN")}
                    >
                      Add to the team
                    </ConfirmButton>
                  )
                }
              >
                <p className="m-0 flex flex-wrap gap-x-4">
                  <span className="min-w-0">{person.email}</span>
                  {person.created_at ? (
                    <span className="text-muted-foreground">Joined {wordyDay(manilaDayOf(person.created_at))}</span>
                  ) : null}
                </p>
              </TeamRow>
            );
          }}
        </TeamList>
        <Pager page={page} pageSize={PAGE} total={found.length} onPage={setPage} />
      </main>
    </>
  );
}
