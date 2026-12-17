"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { PayMongoReturnStage, type PayMongoReturnView } from "@/components/payments/PayMongoReturnStage";
import { syncPayMongoCheckout } from "@/lib/paymongo";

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
      eyebrow="PayMongo checkout"
      title={copy.title}
      body={copy.body}
      href="/reservations"
      actionLabel="View reservations"
      settlesLabel="Booking updates"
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
      setView(result === "cancel" ? "cancelled" : result === "failure" ? "failed" : "pending");
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer = 0;

    const retry = () => {
      attempts += 1;
      if (attempts < 5) {
        timer = window.setTimeout(confirm, 2000);
        return true;
      }
      return false;
    };

    const confirm = () => {
      syncPayMongoCheckout(reference)
        .then((response) => {
          if (cancelled) return;
          if (response.status === "PAID") {
            setView("paid");
            return;
          }
          if (response.status === "FAILED") {
            setView(result === "cancel" ? "cancelled" : "failed");
            return;
          }
          if (!retry()) setView("pending");
        })
        .catch(() => {
          if (cancelled) return;
          if (!retry()) setView(result === "cancel" ? "cancelled" : result === "failure" ? "failed" : "pending");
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
      eyebrow="PayMongo checkout"
      title={copy.title}
      body={copy.body}
      href="/reservations"
      actionLabel="View reservations"
      settlesLabel="Booking updates"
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
      body: "PayMongo received your payment. The vendor will review the booking next."
    };
  }
  if (view === "failed") {
    return {
      title: "Payment didn't go through",
      body: "PayMongo didn't complete the charge. You can try again from your reservations, or upload a receipt instead."
    };
  }
  if (view === "cancelled") {
    return {
      title: "Checkout cancelled",
      body: "No charge was made. You can return to your cart and pay when you're ready."
    };
  }
  if (view === "pending") {
    return {
      title: "We're confirming your payment",
      body: "If you finished paying, the booking will update as soon as PayMongo confirms it. You can leave this page."
    };
  }
  return {
    title: "Confirming with PayMongo",
    body: "PayMongo has the charge. Keep this page open while the house listens for the answer."
  };
}
