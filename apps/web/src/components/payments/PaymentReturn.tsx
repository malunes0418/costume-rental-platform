"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { SnapHand } from "@/components/snap/art";
import type { HeaderTone } from "@/components/snap/SnapHeader";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { settlePayMongoReturn, type PaymentView } from "@/lib/paymongoReturnView";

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
        title={title}
        lead={body}
        aside={happy ? <SnapHand className="-mb-8 h-40 sm:h-64" /> : null}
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
