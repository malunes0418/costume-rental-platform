"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Enough to clear the widest pill, and a slower photo than the print has, so the gold is seen. */
const PILL_SPARK = {
  "--spark-x": "50%",
  "--spark-y": "50%",
  "--spark-to": "420px",
  "--spark-trail": "120ms"
} as CSSProperties;

type SparkLinkProps = {
  href: string;
  /** The words on the button this takes over from. */
  before: string;
  /** It worked just now, so the new button opens out of the old one. */
  fresh: boolean;
  onOpened: () => void;
  /** Where the pill sits, such as `w-full`. */
  className?: string;
  linkClassName: string;
  children: ReactNode;
};

/** The way on, opening through a gold spark over the button that was just pressed. */
export function SparkLink({ href, before, fresh, onOpened, className, linkClassName, children }: SparkLinkProps) {
  const link = useRef<HTMLAnchorElement>(null);

  // The pressed button is gone, and the keyboard was standing on it.
  useEffect(() => {
    if (fresh && document.activeElement === document.body) link.current?.focus({ preventScroll: true });
  }, [fresh]);

  return (
    <span className={cn("relative grid", className)}>
      {/* The old button stays underneath, unseen, so the pill keeps its width. */}
      <span aria-hidden="true" className={cn(linkClassName, "[grid-area:1/1]", fresh ? "opacity-50" : "invisible")}>
        {before}
      </span>
      {fresh ? (
        <span aria-hidden="true" style={PILL_SPARK} className="spark-iris absolute inset-0 rounded-full bg-gold" />
      ) : null}
      <Link
        ref={link}
        href={href}
        style={PILL_SPARK}
        className={cn(linkClassName, "relative [grid-area:1/1]", fresh && "spark-iris spark-iris-look")}
        onAnimationEnd={onOpened}
      >
        {children}
      </Link>
    </span>
  );
}
