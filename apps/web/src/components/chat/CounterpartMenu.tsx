"use client";

import { useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { DotsHorizontalIcon, PersonIcon } from "@radix-ui/react-icons";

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
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors",
              "hover:bg-muted hover:text-foreground",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              "data-[state=open]:bg-brand-coral-soft data-[state=open]:text-primary"
            )}
          >
            <DotsHorizontalIcon className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={6}
          className="z-[220] min-w-[12rem] rounded-xl border-border bg-card p-1 shadow-coral"
        >
          {profileHref ? (
            <DropdownMenuItem
              asChild
              className="cursor-pointer gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-widest"
            >
              <Link href={profileHref}>
                <PersonIcon className="size-3.5 text-primary/80" />
                View profile
              </Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              disabled
              className="gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-widest"
            >
              <PersonIcon className="size-3.5" />
              View profile
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
