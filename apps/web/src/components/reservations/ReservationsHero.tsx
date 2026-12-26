"use client";

interface ReservationsHeroProps {
  savedCount: number;
  activeCount: number;
  pendingPaymentCount: number;
  readyToPayCount: number;
  compact?: boolean;
}

export function ReservationsHero({
  savedCount,
  activeCount,
  pendingPaymentCount,
  readyToPayCount,
  compact = false,
}: ReservationsHeroProps) {
  if (compact) {
    return null;
  }

  const bits = [
    savedCount > 0 ? `${savedCount} in cart` : null,
    activeCount > 0 ? `${activeCount} active` : null,
    pendingPaymentCount > 0 ? `${pendingPaymentCount} awaiting proof` : null,
    readyToPayCount > 0 && pendingPaymentCount === 0 ? `${readyToPayCount} ready to pay` : null,
  ].filter(Boolean);

  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">Orders</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {bits.length > 0 ? bits.join(" · ") : "Your cart and bookings live here."}
      </p>
    </header>
  );
}
