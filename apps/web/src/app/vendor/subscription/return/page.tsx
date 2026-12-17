"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { PayMongoReturnStage, type PayMongoReturnView } from "@/components/payments/PayMongoReturnStage";
import { settlePayMongoReturn } from "@/lib/paymongoReturnView";
import { syncSubscriptionCheckout } from "@/lib/vendor";

type View = PayMongoReturnView;

const PREVIEW_VIEWS: View[] = ["confirming", "paid", "failed", "pending", "cancelled"];

function readPreview(value: string | null): View | null {
  if (process.env.NODE_ENV !== "development") return null;
  return PREVIEW_VIEWS.find((view) => view === value) ?? null;
}

function SubscriptionReturnFallback() {
  const copy = viewCopy("confirming");
  return (
    <PayMongoReturnStage
      view="confirming"
      title={copy.title}
      body={copy.body}
      href="/vendor/subscription"
      actionLabel="View membership"
      subject="membership"
    />
  );
}

function SubscriptionReturnContent() {
  const searchParams = useSearchParams();
  const result = searchParams.get("result");
  const reference = searchParams.get("ref");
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
      syncSubscriptionCheckout(reference)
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
      href="/vendor/subscription"
      actionLabel="View membership"
      subject="membership"
      reference={reference}
    />
  );
}

export default function SubscriptionReturnPage() {
  return (
    <Suspense fallback={<SubscriptionReturnFallback />}>
      <SubscriptionReturnContent />
    </Suspense>
  );
}

function viewCopy(view: View) {
  if (view === "paid") {
    return {
      title: "Membership confirmed",
      body: "Pro Vendor is active for 30 days. Pay again before it ends to add another month."
    };
  }
  if (view === "failed") {
    return {
      title: "Payment didn't go through",
      body: "Try again from the membership page."
    };
  }
  if (view === "cancelled") {
    return {
      title: "Checkout cancelled",
      body: "No charge was made. Membership starts after the ₱29 payment."
    };
  }
  if (view === "pending") {
    return {
      title: "Not confirmed yet",
      body: "You can leave. Membership starts when PayMongo confirms the ₱29 payment."
    };
  }
  return {
    title: "Confirming your payment",
    body: "This usually takes a moment."
  };
}
