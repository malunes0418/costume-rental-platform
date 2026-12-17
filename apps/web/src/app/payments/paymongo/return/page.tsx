"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { PayMongoReturnStage, type PayMongoReturnView } from "@/components/payments/PayMongoReturnStage";
import { syncPayMongoCheckout } from "@/lib/paymongo";
import { settlePayMongoReturn } from "@/lib/paymongoReturnView";

type View = PayMongoReturnView;

const PREVIEW_VIEWS: View[] = ["confirming", "paid", "failed", "pending", "cancelled"];

function readPreview(value: string | null): View | null {
  if (process.env.NODE_ENV !== "development") return null;
  return PREVIEW_VIEWS.find((view) => view === value) ?? null;
}

function PayMongoReturnFallback() {
  const copy = viewCopy("confirming");
  return (
    <PayMongoReturnStage
      view="confirming"
      title={copy.title}
      body={copy.body}
      href="/reservations"
      actionLabel="View reservations"
      subject="reservation"
    />
  );
}

function PayMongoReturnContent() {
  const searchParams = useSearchParams();
  const result = searchParams.get("result");
  const reference = searchParams.get("ref") || searchParams.get("id");
  const preview = readPreview(searchParams.get("preview"));
  const [view, setView] = useState<View>(preview ?? (result === "cancel" ? "cancelled" : "confirming"));

  useEffect(() => {
    if (preview) return;
    if (!reference) {
      setView(settlePayMongoReturn({ result, status: "error", canRetry: false }).view);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer = 0;

    const confirm = () => {
      syncPayMongoCheckout(reference)
        .then((response) => {
          if (cancelled) return;
          const next = settlePayMongoReturn({ result, status: response.status, canRetry: attempts + 1 < 5 });
          if (next.retry) {
            attempts += 1;
            timer = window.setTimeout(confirm, 2000);
            return;
          }
          setView(next.view);
        })
        .catch(() => {
          if (cancelled) return;
          const next = settlePayMongoReturn({ result, status: "error", canRetry: attempts + 1 < 5 });
          if (next.retry) {
            attempts += 1;
            timer = window.setTimeout(confirm, 2000);
            return;
          }
          setView(next.view);
        });
    };

    confirm();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [preview, reference, result]);

  const shown = preview ?? view;
  const copy = viewCopy(shown);

  return (
    <PayMongoReturnStage
      view={shown}
      title={copy.title}
      body={copy.body}
      href="/reservations"
      actionLabel="View reservations"
      subject="reservation"
      reference={reference}
    />
  );
}

export default function PayMongoReturnPage() {
  return (
    <Suspense fallback={<PayMongoReturnFallback />}>
      <PayMongoReturnContent />
    </Suspense>
  );
}

function viewCopy(view: View) {
  if (view === "paid") {
    return {
      title: "Payment confirmed",
      body: "The vendor reviews the reservation next."
    };
  }
  if (view === "failed") {
    return {
      title: "Payment didn't go through",
      body: "Try again from your reservations, or upload a receipt."
    };
  }
  if (view === "cancelled") {
    return {
      title: "Checkout cancelled",
      body: "No charge was made."
    };
  }
  if (view === "pending") {
    return {
      title: "Not confirmed yet",
      body: "You can leave. The reservation updates when PayMongo confirms the payment."
    };
  }
  return {
    title: "Confirming your payment",
    body: "This usually takes a moment."
  };
}
