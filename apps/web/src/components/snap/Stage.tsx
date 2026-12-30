import { useId, type ReactNode } from "react";

import { CurvedHem } from "@/components/snap/art";
import type { HeaderTone } from "@/components/snap/SnapHeader";
import { cn } from "@/lib/utils";

type StageProps = {
  title: ReactNode;
  /** One line under the title. */
  lead?: ReactNode;
  tone?: HeaderTone;
  /** Buttons under the lead. */
  children?: ReactNode;
  /** Sits to the right of the title on wide screens. */
  aside?: ReactNode;
  size?: "big" | "medium" | "small";
  live?: boolean;
};

const SIZES = {
  big: "text-[clamp(44px,7.4vw,94px)] leading-[.94]",
  medium: "text-[clamp(38px,5.6vw,72px)] leading-[.96]",
  small: "text-[clamp(32px,4.2vw,52px)] leading-none"
};

// A pill in the stage's own colour would vanish into it.
const COLOURS: Record<HeaderTone, string> = {
  coral: "bg-coral text-ink [&_[data-tone=act]]:bg-ink [&_[data-tone=act]]:text-white",
  ink: "bg-ink text-white [&_[data-tone=good]]:bg-white [&_[data-tone=good]]:text-ink"
};

/** The coloured top of a page: it carries on from the header and ends in the curved hem. */
export function Stage({ title, lead, tone = "coral", children, aside, size = "medium", live = false }: StageProps) {
  const titleId = useId();
  return (
    <>
      <section aria-labelledby={titleId} className={COLOURS[tone]}>
        <div className="shell shell-narrow flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-3 pt-3 sm:pt-4">
          <div className="min-w-0 max-w-[52rem] flex-1 basis-[22rem]">
            <h1 id={titleId} aria-live={live ? "polite" : undefined} className={cn("m-0 break-words", SIZES[size])}>
              {title}
            </h1>
            {lead ? <p className="m-0 mt-3.5 max-w-[38em] text-[17px] font-medium sm:text-[19px]">{lead}</p> : null}
            {children ? <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div> : null}
          </div>
          {aside}
        </div>
      </section>
      <CurvedHem tone={tone} />
    </>
  );
}
