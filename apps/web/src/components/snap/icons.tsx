import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

function Icon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      className={cn("block size-6 shrink-0", className)}
    >
      {children}
    </svg>
  );
}

type IconProps = { className?: string };

export const SearchIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </Icon>
);

export const SparkleIcon = (props: IconProps) => (
  <Icon {...props}>
    <path
      transform="translate(1 1) scale(.917)"
      d="M12 0C12.7 7.7 16.3 11.3 24 12C16.3 12.7 12.7 16.3 12 24C11.3 16.3 7.7 12.7 0 12C7.7 11.3 11.3 7.7 12 0Z"
    />
  </Icon>
);

export const HangerIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 8c0-2 2.5-1.8 2.5-3.8A2.5 2.5 0 0 0 9.6 4M12 8l9 7.5c1 .9.5 2.5-1 2.5H4c-1.5 0-2-1.6-1-2.5z" />
  </Icon>
);

export const BubbleIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 5h16v11H10l-5 4v-4H4z" />
  </Icon>
);

export const BellIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M6 17V10.5a6 6 0 0 1 12 0V17l1.5 1.5h-15zM10 21h4" />
  </Icon>
);

export const TodayIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8" />
  </Icon>
);

export const BoxIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 8l8-4.5L20 8v8.5l-8 4.500-8-4.500zM4 8l8 4.500L20 8M12 12.500V21" />
  </Icon>
);

export const ArrowIcon = ({ back = false, ...props }: IconProps & { back?: boolean }) => (
  <Icon {...props}>
    <path d={back ? "M14.5 5L7.5 12l7 7" : "M9.5 5l7 7-7 7"} />
  </Icon>
);
