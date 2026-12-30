import Link from "next/link";
import type { ReactNode } from "react";

import { StatusPill } from "@/components/snap/StatusPill";
import type { Label } from "@/lib/bookingStatus";
import { cn } from "@/lib/utils";

type TeamRowProps = {
  /** A photo or avatar on the left. */
  picture?: ReactNode;
  title: ReactNode;
  /** The title opens this. */
  href?: string;
  onOpen?: () => void;
  label?: Label;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
} & Omit<React.ComponentProps<"li">, "title">;

/** One line of words, with a full 44px to tap. */
const OPENS = "relative rounded-md outline-offset-2 before:absolute before:inset-x-0 before:-inset-y-2 hover:underline";

/** One thing in a team list: what it is on the left, what to do about it on the right. */
export function TeamRow({ picture, title, href, onOpen, label, children, actions, className, ...rest }: TeamRowProps) {
  return (
    <li
      className={cn("flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4 first:border-t", className)}
      {...rest}
    >
      {picture ? <div className="shrink-0 self-start">{picture}</div> : null}
      <div className="min-w-0 flex-1 basis-[170px] break-words">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="m-0 text-[22px] leading-tight">
            {href ? (
              <Link href={href} className={cn(OPENS, "no-underline")}>
                {title}
              </Link>
            ) : onOpen ? (
              <button type="button" onClick={onOpen} className={cn(OPENS, "border-0 bg-transparent p-0 text-left")}>
                {title}
              </button>
            ) : (
              title
            )}
          </h3>
          {label ? <StatusPill tone={label.tone}>{label.label}</StatusPill> : null}
        </div>
        {children}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </li>
  );
}
