"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { SnapHand, Sparkle } from "@/components/snap/art";
import { PayPanel } from "@/components/snap/PayPanel";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { useShop } from "@/lib/ShopContext";
import { useBackFromCheckout } from "@/lib/useBackFromCheckout";
import { createSubscriptionCheckout, getMySubscription, type Subscription } from "@/lib/vendor";

const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Manila" });

export default function MembershipPage() {
  const { profile } = useShop();
  const [membership, setMembership] = useState<Subscription | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paying, setPaying] = useState(false);
  const fee = Math.round(profile.fee_rate * 1000) / 10;

  useEffect(() => {
    let cancelled = false;
    getMySubscription()
      .then((result) => {
        if (!cancelled) setMembership(result ?? null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useBackFromCheckout(() => setPaying(false));

  async function pay() {
    setPaying(true);
    try {
      const { checkoutUrl } = await createSubscriptionCheckout("PRO");
      window.location.assign(checkoutUrl);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "PayMongo didn't open. Try again.");
      setPaying(false);
    }
  }

  const active = membership && ["ACTIVE", "TRIALING"].includes(membership.status) ? membership : null;

  return (
    <>
      <Stage
        tone="ink"
        title={active ? "You're a Pro shop" : "Go Pro for ₱29 a month"}
        lead={active ? `Paid until ${day(active.end_date)}.` : "It covers 30 days at a time. Nothing renews by itself."}
        aside={<SnapHand className="-mb-8 hidden h-60 text-coral sm:block" />}
      />
      <main className="shell shell-narrow grid gap-9 pb-16 pt-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-14">
        {failed ? (
          <LoadFailure
            className="lg:col-span-2"
            message="We couldn't load your membership."
            onRetry={() => {
              setFailed(false);
              setAttempt((count) => count + 1);
            }}
          />
        ) : (
          <>
            <section>
              <h2 className="m-0 mb-4 text-[32px]">What every shop gets</h2>
              <ul className="m-0 grid list-none gap-3 p-0 text-lg">
                {[
                  "List as many costumes as you like.",
                  "Talk to renters in the chat.",
                  "See what you earned on every rental.",
                  "Write to support@snapcos.com when a booking needs a person."
                ].map((line) => (
                  <li key={line} className="flex gap-3">
                    <Sparkle className="mt-1 size-5 shrink-0 text-gold" />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="m-0 mt-5 max-w-[40em]">
                SnapCos keeps {fee}% of each finished rental, with or without a membership. Paying doesn&apos;t move your
                costumes up in search.
              </p>
            </section>
            <PayPanel title={active ? active.plan_name : "Pro shop"} aria-busy={membership === undefined}>
              {active ? (
                <p className="m-0">
                  Started {day(active.start_date)}. Pay again before {day(active.end_date)} to add another 30 days. To cancel,
                  write to{" "}
                  <a href="mailto:support@snapcos.com" className="font-bold text-white">
                    support@snapcos.com
                  </a>
                  .
                </p>
              ) : (
                <p className="m-0">
                  <span className="font-display text-[56px] leading-none text-gold">₱29</span> for 30 days
                </p>
              )}
              <Button size="lg" disabled={paying || membership === undefined} onClick={pay}>
                {paying ? "Opening PayMongo" : active ? "Add 30 days" : "Pay with PayMongo"}
              </Button>
            </PayPanel>
          </>
        )}
        <Link href="/vendor" className={buttonVariants({ variant: "secondary", className: "justify-self-start" })}>
          Back to today
        </Link>
      </main>
    </>
  );
}
