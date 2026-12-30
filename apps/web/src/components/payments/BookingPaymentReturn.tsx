"use client";

import { PaymentReturn } from "@/components/payments/PaymentReturn";
import { syncPayMongoCheckout } from "@/lib/paymongo";

const rentals = { href: "/reservations", action: "See your rentals" };
const cart = { href: "/cart", action: "Back to your cart" };

const COPY = {
  confirming: { title: "Checking your payment", body: "Usually a few seconds.", ...rentals },
  paid: { title: "Oh snap, it's paid!", body: "The shop checks your dates next. It ships once they say yes.", ...rentals },
  failed: { title: "That payment didn't go through", body: "You can try again from your cart.", ...cart },
  pending: {
    title: "Still waiting on PayMongo",
    body: "You can leave this page. Your rental updates itself when the payment clears.",
    ...rentals
  },
  cancelled: { title: "You haven't paid yet", body: "You left before paying. Your cart is as you left it.", ...cart }
};

export function BookingPaymentReturn() {
  return <PaymentReturn check={syncPayMongoCheckout} copy={COPY} />;
}
