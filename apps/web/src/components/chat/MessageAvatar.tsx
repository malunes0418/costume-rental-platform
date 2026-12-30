"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { resolveApiAsset } from "@/lib/assets";
import { cn } from "@/lib/utils";

export type MessageAvatarSize = "sm" | "md" | "lg" | "xl";

export type MessageAvatarProps = {
  name?: string | null;
  avatarUrl?: string | null;
  isOnline?: boolean;
  size?: MessageAvatarSize;
  className?: string;
};

export function initialsFromName(name?: string | null): string {
  if (!name?.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function MessageAvatar({
  name,
  avatarUrl,
  isOnline = false,
  size = "md",
  className
}: MessageAvatarProps) {
  const src = avatarUrl ? resolveApiAsset(avatarUrl) : "";
  const initials = initialsFromName(name);

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <Avatar
        size={size === "sm" ? "sm" : "lg"}
        className={cn("bg-gold", size === "lg" && "data-[size=lg]:size-14", size === "xl" && "data-[size=lg]:size-28")}
      >
        {src ? <AvatarImage src={src} alt="" className="object-cover" /> : null}
        <AvatarFallback
          className={cn("bg-gold font-bold uppercase text-ink", size === "xl" ? "text-3xl" : "text-[13px]")}
        >
          {initials}
        </AvatarFallback>
      </Avatar>
      {isOnline ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute rounded-full bg-[#1d8a5b] ring-2 ring-white",
            size === "sm" ? "bottom-0 right-0 size-1.5" : "bottom-0 right-0 size-2.5"
          )}
        />
      ) : null}
    </span>
  );
}
