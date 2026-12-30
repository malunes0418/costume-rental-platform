"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { SnapHand, SnapRays } from "@/components/snap/art";
import type { HeaderTone } from "@/components/snap/SnapHeader";
import { NameIn } from "@/components/snap/SnapPrint";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { settlePayMongoReturn, type PaymentView } from "@/lib/paymongoReturnView";
import { cn } from "@/lib/utils";

const MAX_CHECKS = 5;
const CHECK_EVERY_MS = 2000;
const VIEWS: readonly PaymentView[] = ["confirming", "paid", "failed", "pending", "cancelled"];

type Copy = { title: string; body: string; href: string; action: string };

type PaymentReturnProps = {
  /** Asks our server to check this payment with PayMongo. */
  check: (reference: string) => Promise<{ status: "PAID" | "FAILED" | "PENDING" }>;
  copy: Record<PaymentView, Copy>;
  tone?: HeaderTone;
};

/** Development only: `?preview=paid` shows a state without paying. */
function previewOf(value: string | null) {
  return process.env.NODE_ENV === "development" ? (VIEWS.find((view) => view === value) ?? null) : null;
}

/** Winds back while we ask, and only lets go once the payment is in. */
function PayingHand({ paid }: { paid: boolean }) {
  return (
    <div className="relative -mb-8 pr-10 pt-10 sm:pr-14 sm:pt-14">
      {paid ? (
        <SnapRays className="absolute left-[13px] top-0 h-[64px] w-[87px] origin-[43px_19px] animate-spark-pop sm:left-[22px] sm:h-[102px] sm:w-[139px] sm:origin-[70px_30px]" />
      ) : null}
      <SnapHand
        key={paid ? "paid" : "asking"}
        className={cn(
          "h-40 origin-[15%_100%] sm:h-64",
          paid
            ? "animate-hand-snap"
            : "rotate-[16deg] transition-[rotate] duration-150 ease-(--ease-snap) starting:rotate-0 motion-reduce:rotate-0"
        )}
      />
    </div>
  );
}

/** Where PayMongo sends people back to. It never says "paid" until our server has checked. */
export function PaymentReturn({ check, copy, tone = "coral" }: PaymentReturnProps) {
  const params = useSearchParams();
  const result = params.get("result");
  const reference = params.get("ref") || params.get("id");
  const preview = previewOf(params.get("preview"));
  const [settled, setSettled] = useState<PaymentView | null>(null);
  const waits = Boolean(reference) && !preview;

  useEffect(() => {
    if (!waits || !reference) return;
    let cancelled = false;
    let checks = 0;
    let timer = 0;

    async function confirm(ref: string) {
      const status = await check(ref).then(
        (response) => response.status,
        () => "error" as const
      );
      if (cancelled) return;
      checks += 1;
      const next = settlePayMongoReturn({ result, status, canRetry: checks < MAX_CHECKS });
      if (next.retry) timer = window.setTimeout(() => void confirm(ref), CHECK_EVERY_MS);
      else setSettled(next.view);
    }

    void confirm(reference);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [check, reference, result, waits]);

  function firstView(): PaymentView {
    if (!waits) return settlePayMongoReturn({ result, status: "error", canRetry: false }).view;
    return result === "cancel" ? "cancelled" : "confirming";
  }

  const view = preview ?? settled ?? firstView();
  const { title, body, href, action } = copy[view];
  const happy = view === "confirming" || view === "paid";

  return (
    <main>
      <Stage
        live
        tone={tone}
        title={
          view === "paid" ? (
            // Nothing stands in for the title here, so the first word doesn't wait for the hand.
            <span className="[--name-wait:0ms]">
              <NameIn>{title}</NameIn>
            </span>
          ) : (
            title
          )
        }
        lead={body}
        aside={happy ? <PayingHand paid={view === "paid"} /> : null}
      >
        <Link href={href} className={buttonVariants({ variant: tone === "coral" ? "ink" : "default", size: "lg" })}>
          {action}
        </Link>
      </Stage>
      {reference ? (
        <div className="shell shell-narrow pb-16 pt-5">
          <p className="m-0 break-all text-muted-foreground">Payment reference: {reference}</p>
        </div>
      ) : null}
    </main>
  );
}
