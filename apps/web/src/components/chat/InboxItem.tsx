import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { counterpartDisplayName, type InboxRow } from "@/lib/conversations";
import { relativeNotificationTime } from "@/lib/notificationDisplay";
import { cn } from "@/lib/utils";

type InboxItemProps = { row: InboxRow; userId: number; active: boolean; onOpen: () => void };

export function InboxItem({ row, userId, active, onOpen }: InboxItemProps) {
  const name = counterpartDisplayName(row.counterpart);
  const unread = row.unread_count > 0;
  const said = row.last_message?.content?.trim();
  const mine = Number(row.last_message?.sender_id) === Number(userId);

  return (
    <div role="listitem">
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? "page" : undefined}
        aria-label={`Chat with ${name}${row.costume ? ` about ${row.costume.name}` : ""}${unread ? `, ${row.unread_count} new` : ""}`}
        className={cn(
          "grid w-full grid-cols-[60px_minmax(0,1fr)] items-center gap-3.5 rounded-[20px] border-0 p-2.5 text-left",
          active ? "bg-near" : "bg-transparent hover:bg-tile"
        )}
      >
        {row.costume ? (
          <CostumePhoto photo={{ image_url: row.costume.primary_image ?? "" }} alt="" className="rounded-[10px]" />
        ) : (
          <MessageAvatar name={name} avatarUrl={row.counterpart.avatar_url} size="lg" />
        )}
        <span className="min-w-0">
          <span className="flex items-baseline justify-between gap-3">
            <strong className="truncate">{name}</strong>
            <span className="shrink-0 text-[15px] text-muted-foreground">
              {relativeNotificationTime(row.last_message?.created_at ?? row.updated_at)}
            </span>
          </span>
          {row.costume ? <span className="block truncate leading-snug">{row.costume.name}</span> : null}
          <span className="flex items-center gap-2">
            <span
              className={cn("min-w-0 flex-1 truncate leading-snug", unread ? "font-bold" : "text-muted-foreground")}
            >
              {said ? `${mine ? "You: " : ""}${said}` : "No messages yet"}
            </span>
            {unread ? (
              <span
                aria-hidden="true"
                className="grid h-6 min-w-6 place-items-center rounded-full bg-coral px-1.5 text-[13px] font-bold"
              >
                {row.unread_count > 9 ? "9+" : row.unread_count}
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </div>
  );
}
