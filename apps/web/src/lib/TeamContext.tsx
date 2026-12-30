"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { toast } from "sonner";

import { adminGetOverview, type AdminOverview } from "./admin";
import { useLoaded } from "./useLoaded";

type Team = {
  overview: AdminOverview | null;
  overviewFailed: boolean;
  refresh: () => void;
  /** Does one thing, says how it went, and updates the counts. Answers whether it worked. */
  run: (work: () => Promise<unknown>, done: string) => Promise<boolean>;
};

const TeamContext = createContext<Team | null>(null);

export function TeamProvider({ children }: { children: ReactNode }) {
  const { data, failed, reload } = useLoaded("overview", adminGetOverview);
  const run = useCallback(
    async (work: () => Promise<unknown>, done: string) => {
      try {
        await work();
        toast(done);
        reload();
        return true;
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
        return false;
      }
    },
    [reload]
  );
  const value = useMemo(
    () => ({ overview: data, overviewFailed: failed, refresh: reload, run }),
    [data, failed, reload, run]
  );
  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const team = useContext(TeamContext);
  if (!team) throw new Error("useTeam needs a TeamProvider");
  return team;
}
