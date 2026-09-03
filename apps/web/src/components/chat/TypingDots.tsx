"use client";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { cn } from "@/lib/utils";

export type TypingDotsProps = {
  name: string;
  avatarUrl?: string | null;
  isOnline?: boolean;
};

export function TypingDots({ name, avatarUrl, isOnline = false }: TypingDotsProps) {
  const label = `${name} is typing…`;

  return (
    <div
      data-testid="typing-indicator"
      className="flex items-center gap-2 text-muted-foreground"
      aria-live="polite"
      aria-label={label}
    >
      <MessageAvatar name={name} avatarUrl={avatarUrl} isOnline={isOnline} size="sm" />
      <div className="flex min-w-0 items-center gap-2 rounded-xl bg-muted px-3 py-2">
        <span className="flex items-center gap-0.5" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
          <span className="size-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
          <span className="size-1.5 rounded-full bg-current animate-bounce" />
        </span>
        <span className={cn("truncate text-xs")}>{label}</span>
      </div>
    </div>
  );
}
