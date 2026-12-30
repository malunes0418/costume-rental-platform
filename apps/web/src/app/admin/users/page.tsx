"use client";

import { useState } from "react";

import { Pager, TeamList } from "@/components/admin/TeamList";
import { TeamRow } from "@/components/admin/TeamRow";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { Stage } from "@/components/snap/Stage";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { adminListUsers, adminSetRole, type AdminUser } from "@/lib/admin";
import { useAuth } from "@/lib/auth";
import type { Label } from "@/lib/bookingStatus";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

const PAGE = 30;

function roleOf(person: AdminUser): Label {
  if (person.role === "ADMIN") return { label: "Team", tone: "good" };
  if (person.vendor_status === "APPROVED") return { label: "Shop", tone: "wait" };
  return { label: "Renter", tone: "quiet" };
}

export default function TeamUsersPage() {
  const { user } = useAuth();
  const { run } = useTeam();
  const list = useLoaded("users", adminListUsers);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = search.trim().toLowerCase();
  const found = (list.data ?? []).filter((person) =>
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
      <main className="shell shell-narrow pb-16 pt-5">
        <Input
          type="search"
          aria-label="Find a person"
          placeholder="Name or email"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="mb-5 w-full sm:w-80"
        />
        <h2 className="sr-only">People</h2>
        <TeamList list={list} rows={found.slice((page - 1) * PAGE, page * PAGE)} empty="Nobody by that name.">
          {(person) => {
            const name = person.name || person.email || `User ${person.id}`;
            const onTeam = person.role === "ADMIN";
            return (
              <TeamRow
                key={person.id}
                picture={<MessageAvatar name={name} avatarUrl={person.avatar_url} size="lg" />}
                title={name}
                href={person.vendor_status === "APPROVED" ? `/vendors/${person.id}` : undefined}
                label={roleOf(person)}
                actions={
                  Number(person.id) === Number(user?.id) ? (
                    <span className="text-muted-foreground">You</span>
                  ) : onTeam ? (
                    <ConfirmButton
                      variant="secondary"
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
                      variant="secondary"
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
                <p className="m-0">{person.email}</p>
                {person.created_at ? (
                  <p className="m-0 text-muted-foreground">Joined {wordyDay(manilaDayOf(person.created_at))}</p>
                ) : null}
              </TeamRow>
            );
          }}
        </TeamList>
        <Pager page={page} pageSize={PAGE} total={found.length} onPage={setPage} />
      </main>
    </>
  );
}
