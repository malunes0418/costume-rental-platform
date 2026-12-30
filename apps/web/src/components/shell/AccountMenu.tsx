"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { useAuth } from "@/lib/auth";

export type AccountLink = { href: string; label: string };

export function AccountMenu({ links }: { links: AccountLink[] }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Your account"
        className="grid size-11 place-items-center rounded-full border-0 bg-transparent p-0"
      >
        <MessageAvatar name={user.name || user.email} avatarUrl={user.avatar_url} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        <p className="m-0 truncate px-3 pb-1.5 pt-2 text-[15px] text-muted-foreground">{user.name || user.email}</p>
        {links.map((link) => (
          <DropdownMenuItem key={link.href} asChild>
            <Link href={link.href}>{link.label}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            void logout().then(() => router.replace("/login"));
          }}
        >
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
