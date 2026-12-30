"use client";

import { useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { DotsHorizontalIcon } from "@radix-ui/react-icons";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import type { ConversationCounterpart } from "@/lib/conversations";
import { cn } from "@/lib/utils";

export type CounterpartMenuProps = {
  counterpart: ConversationCounterpart;
  children?: ReactNode;
  className?: string;
};

function publicProfileHref(url: string): string | null {
  if (/^\/(?:vendors|users)\/\d+$/.test(url)) return url;
  return null;
}

export function CounterpartMenu({ counterpart, children, className }: CounterpartMenuProps) {
  const [open, setOpen] = useState(false);
  const profileHref = publicProfileHref(counterpart.profile_url);

  const isShop = counterpart.profile_type === "vendor";

  function handleContextMenu(event: MouseEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)} data-testid="counterpart-menu">
      {children ? (
        <div className="flex min-w-0 flex-1 items-center gap-2" onContextMenu={handleContextMenu}>
          {children}
        </div>
      ) : null}
      <DropdownMenu open={open} onOpenChange={setOpen} modal>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Conversation actions"
            aria-haspopup="menu"
            className="grid size-11 shrink-0 place-items-center rounded-full border-0 bg-transparent p-0 text-inherit hover:bg-ink-soft"
          >
            <DotsHorizontalIcon className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={6}
          className="z-[220] min-w-[12rem]"
        >
          <DropdownMenuItem asChild={Boolean(profileHref)} disabled={!profileHref}>
            {profileHref ? (
              <Link href={profileHref}>{isShop ? "See the shop" : "See their profile"}</Link>
            ) : (
              <span>No profile to show</span>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
