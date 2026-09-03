"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { DotsHorizontalIcon, PersonIcon } from "@radix-ui/react-icons";

import { useClickOutside } from "@/hooks/useClickOutside";
import type { ConversationCounterpart } from "@/lib/conversations";
import { cn } from "@/lib/utils";

const MENU_WIDTH = 196;

export type CounterpartMenuProps = {
  counterpart: ConversationCounterpart;
  children?: ReactNode;
  className?: string;
};

function publicProfileHref(url: string): string | null {
  if (/^\/(?:vendors|users)\/\d+$/.test(url)) return url;
  return null;
}

function clampMenuPosition(x: number, y: number) {
  const width = MENU_WIDTH;
  const height = 52;
  return {
    top: Math.min(Math.max(8, y), window.innerHeight - height - 8),
    left: Math.min(Math.max(8, x), window.innerWidth - width - 8)
  };
}

export function CounterpartMenu({ counterpart, children, className }: CounterpartMenuProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const profileHref = publicProfileHref(counterpart.profile_url);
  const outsideRefs: RefObject<HTMLElement | null>[] = [panelRef, triggerRef, targetRef];

  useEffect(() => {
    setMounted(true);
  }, []);

  useClickOutside({
    ref: outsideRefs,
    callback: () => setOpen(false)
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function openFromButton() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition(clampMenuPosition(rect.right - MENU_WIDTH, rect.bottom + 6));
    }
    setOpen((current) => !current);
  }

  function handleContextMenu(event: MouseEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setPosition(clampMenuPosition(event.clientX, event.clientY));
    setOpen(true);
  }

  const menu =
    open && mounted
      ? createPortal(
          <div
            ref={panelRef}
            role="menu"
            aria-label="Conversation actions"
            className="floating-panel fixed z-[220] min-w-[12rem] overflow-hidden p-1 shadow-coral"
            style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
          >
            {profileHref ? (
              <Link
                href={profileHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
              >
                <PersonIcon className="size-3.5 text-primary/80" />
                View profile
              </Link>
            ) : (
              <span
                role="menuitem"
                aria-disabled="true"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground/60"
              >
                <PersonIcon className="size-3.5" />
                View profile
              </span>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)} data-testid="counterpart-menu">
      {children ? (
        <div ref={targetRef} className="flex min-w-0 flex-1 items-center gap-2" onContextMenu={handleContextMenu}>
          {children}
        </div>
      ) : null}
      <button
        ref={triggerRef}
        type="button"
        aria-label="Conversation actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={openFromButton}
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors",
          open ? "bg-brand-coral-soft text-primary" : "hover:bg-muted hover:text-foreground"
        )}
      >
        <DotsHorizontalIcon className="size-3.5" />
      </button>
      {menu}
    </div>
  );
}
