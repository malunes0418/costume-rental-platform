import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PayMongoReturnView = "confirming" | "paid" | "failed" | "pending" | "cancelled";

type CueState = "done" | "now" | "next" | "stopped";

type Cue = {
  label: string;
  detail: string;
  state: CueState;
};

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";

type PayMongoReturnStageProps = {
  view: PayMongoReturnView;
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  actionLabel: string;
  settlesLabel: string;
  reference?: string | null;
};

export function PayMongoReturnStage({
  view,
  eyebrow,
  title,
  body,
  href,
  actionLabel,
  settlesLabel,
  reference
}: PayMongoReturnStageProps) {
  const waiting = view === "confirming";
  const cues = cuesFor(view, settlesLabel);

  return (
    <section className="relative flex min-h-[36rem] flex-1 flex-col overflow-hidden bg-background text-foreground lg:flex-row">
      <div className="login-stage-spotlight" aria-hidden="true" />
      <div className="relative flex flex-1 flex-col justify-center px-6 py-14 md:px-16 md:py-20">
        <div role="status" aria-live="polite" aria-atomic="true">
          <p className={cn(actionLabelClass, "text-primary")}>{eyebrow}</p>
          <h1
            className={cn(
              "mt-4 font-display text-5xl font-semibold leading-[0.92] tracking-tight text-foreground md:text-7xl",
              waiting || view === "pending" ? "max-w-[11ch]" : "max-w-[16ch]"
            )}
          >
            {title}
          </h1>
          <p className="mt-6 max-w-[38ch] text-base leading-relaxed text-muted-foreground">{body}</p>
        </div>
        <div className="mt-10">
          {waiting ? (
            <Link
              href={href}
              className={cn(
                actionLabelClass,
                "inline-flex text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              )}
            >
              {actionLabel}
            </Link>
          ) : (
            <Link href={href} className={cn(buttonVariants({ size: "lg" }), actionLabelClass, "inline-flex h-11 px-6")}>
              {actionLabel}
            </Link>
          )}
        </div>
      </div>

      <aside className="relative flex flex-col justify-center border-t border-border px-6 py-10 md:px-16 lg:w-[42%] lg:border-t-0 lg:border-l lg:px-14 lg:py-20">
        <p className={cn(actionLabelClass, "text-muted-foreground")}>Call sheet</p>
        <ol className="mt-8 flex flex-col gap-8">
          {cues.map((cue, index) => (
            <li
              key={cue.label}
              className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 sm:grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:items-center"
              aria-current={cue.state === "now" ? "step" : undefined}
            >
              <span
                className={cn(
                  "font-display text-3xl font-semibold leading-none tabular-nums",
                  cue.state === "next" ? "text-muted-foreground" : "text-primary"
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  {cue.state === "now" ? (
                    <span className="paymongo-wait-live size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                  <span
                    className={cn(
                      "text-base font-medium text-foreground",
                      cue.state === "next" && "text-muted-foreground"
                    )}
                  >
                    {cue.label}
                  </span>
                </span>
                {cue.state === "now" ? (
                  <span className="paymongo-wait-rail mt-3 block w-full max-w-48 bg-primary" aria-hidden="true" />
                ) : null}
              </span>
              <span className={cn(actionLabelClass, "col-start-2 text-muted-foreground sm:col-start-auto sm:text-right")}>
                {cue.detail}
              </span>
            </li>
          ))}
        </ol>
        {reference ? (
          <p className="mt-12 max-w-[42ch] border-t border-border pt-6">
            <span className={cn(actionLabelClass, "text-muted-foreground")}>Reference</span>
            <span className="mt-2 block break-all text-sm leading-relaxed text-foreground">{reference}</span>
          </p>
        ) : null}
      </aside>
    </section>
  );
}

function cuesFor(view: PayMongoReturnView, settlesLabel: string): Cue[] {
  if (view === "paid") {
    return [
      { label: "Charge sent", detail: "Done", state: "done" },
      { label: "PayMongo confirmed", detail: "Done", state: "done" },
      { label: settlesLabel, detail: "Done", state: "done" }
    ];
  }
  if (view === "failed") {
    return [
      { label: "Charge sent", detail: "Done", state: "done" },
      { label: "PayMongo declined", detail: "Stopped", state: "stopped" },
      { label: settlesLabel, detail: "Waiting", state: "next" }
    ];
  }
  if (view === "cancelled") {
    return [
      { label: "Checkout closed", detail: "Done", state: "done" },
      { label: "No charge made", detail: "Done", state: "done" },
      { label: settlesLabel, detail: "Waiting", state: "next" }
    ];
  }
  if (view === "pending") {
    return [
      { label: "Charge sent", detail: "Done", state: "done" },
      { label: "Still with PayMongo", detail: "Hold", state: "now" },
      { label: settlesLabel, detail: "Next", state: "next" }
    ];
  }
  return [
    { label: "Charge sent", detail: "Done", state: "done" },
    { label: "Waiting on PayMongo", detail: "Now", state: "now" },
    { label: settlesLabel, detail: "Next", state: "next" }
  ];
}
