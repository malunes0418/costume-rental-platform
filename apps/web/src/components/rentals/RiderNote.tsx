import type { useTracking } from "@/components/rentals/RentalActions";

/** Who is carrying the costume right now. */
export function RiderNote({ order }: { order: ReturnType<typeof useTracking> }) {
  if (!order?.driver_name) return null;
  return (
    <p className="shell shell-narrow m-0 pt-4">
      <strong>{order.driver_name}</strong> has it
      {order.driver_phone ? (
        <>
          . Call{" "}
          <a href={`tel:${order.driver_phone}`} className="font-bold">
            {order.driver_phone}
          </a>
        </>
      ) : null}
      .
    </p>
  );
}
