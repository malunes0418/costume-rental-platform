import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PayMongoReturnView = "confirming" | "paid" | "failed" | "pending" | "cancelled";
export type PayMongoReturnSubject = "reservation" | "membership";

type CueState = "done" | "now" | "later";

type Cue = {
  label: string;
  state: CueState;
};

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

type PayMongoReturnStageProps = {
  view: PayMongoReturnView;
  title: string;
  body: string;
  href: string;
  actionLabel: string;
  subject: PayMongoReturnSubject;
  reference?: string | null;
};

export function PayMongoReturnStage({
  view,
  title,
  body,
  href,
  actionLabel,
  subject,
  reference
}: PayMongoReturnStageProps) {
  const waiting = view === "confirming";
  const cues = cuesFor(view, subject);

  return (
    <section className="flex min-h-[36rem] flex-1 flex-col justify-center bg-background px-6 py-16 text-foreground md:px-20 md:py-24">
      <div className="flex w-full max-w-xl flex-col gap-12">
        <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-col gap-5">
          <h1 className="max-w-[16ch] font-display text-5xl font-semibold leading-[1.02] tracking-tight text-foreground md:text-6xl">
            {title}
          </h1>
          <p className="max-w-[36ch] text-base leading-relaxed text-muted-foreground">{body}</p>
        </div>

        {cues.length > 0 ? (
        <ol className="flex flex-col gap-6">
          {cues.map((cue, index) => (
            <li
              key={cue.label}
              className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-4"
              aria-current={cue.state === "now" ? "step" : undefined}
            >
              <span
                className={cn(
                  "font-display text-3xl font-semibold leading-none tabular-nums",
                  cue.state === "later" ? "text-muted-foreground" : "text-primary"
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block text-base font-medium",
                    cue.state === "later" ? "text-muted-foreground" : "text-foreground"
                  )}
                >
                  {cue.label}
                </span>
                {cue.state === "now" ? (
                  <span className="paymongo-wait-rail mt-3 block w-full max-w-40 bg-primary" aria-hidden="true" />
                ) : null}
              </span>
            </li>
          ))}
        </ol>
        ) : null}

        <div className="flex flex-col items-start gap-8">
          {waiting ? (
            <Link
              href={href}
              className={cn(
                actionLabelClass,
                "text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              )}
            >
              {actionLabel}
            </Link>
          ) : (
            <Link href={href} className={cn(buttonVariants({ size: "lg" }), actionLabelClass, "inline-flex h-11 px-6")}>
              {actionLabel}
            </Link>
          )}
          {reference ? (
            <p className="max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
              <span className={actionLabelClass}>Payment reference</span>
              <span className="mt-2 block break-all">{reference}</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function cuesFor(view: PayMongoReturnView, subject: PayMongoReturnSubject): Cue[] {
  const marked = subject === "membership" ? "Membership is active" : "Reservation marked paid";
  const unmarked = subject === "membership" ? "Membership has not started" : "Reservation not marked paid";

  if (view === "cancelled") return [];
  if (view === "paid") {
    return [
      { label: "Payment sent", state: "done" },
      { label: "PayMongo confirmed", state: "done" },
      { label: marked, state: "done" }
    ];
  }
  if (view === "failed") {
    return [
      { label: "Payment sent", state: "done" },
      { label: "Payment not completed", state: "now" },
      { label: unmarked, state: "done" }
    ];
  }
  if (view === "pending") {
    return [
      { label: "Payment sent", state: "done" },
      { label: "Waiting on PayMongo", state: "now" },
      { label: unmarked, state: "later" }
    ];
  }
  return [
    { label: "Payment sent", state: "done" },
    { label: "Waiting on PayMongo", state: "now" },
    { label: unmarked, state: "later" }
  ];
}
