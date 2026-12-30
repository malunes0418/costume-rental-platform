import Link from "next/link";

import { DateTrio } from "@/components/snap/DateTrio";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { StatusPill } from "@/components/snap/StatusPill";
import { addressLine } from "@/lib/addresses";
import { resolveApiAsset } from "@/lib/assets";
import { amountPaid, depositSentence, paymentLabel, refundSentence } from "@/lib/bookingStatus";
import { rentalDays } from "@/lib/cart";
import type { LocationSnapshot } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { shopKeeps, shortName } from "@/lib/shopDesk";
import type { ShopReservation } from "@/lib/vendor";
import { tripFromRange } from "@/lib/wearDate";

function Place({ title, location, own }: { title: string; location?: LocationSnapshot | null; own?: boolean }) {
  return (
    <div className="min-w-0">
      <h2 className="m-0 mb-1.5 text-[23px]">{title}</h2>
      {own || !location ? (
        <p className="m-0">{location ? addressLine(location) : "Your shop"}</p>
      ) : (
        <p className="m-0 break-words">
          {location.contact_name ? <strong className="block">{location.contact_name}</strong> : null}
          {addressLine(location)}
          {location.phone_number ? (
            <a href={`tel:${location.phone_number}`} className="block w-fit font-bold">
              {location.phone_number}
            </a>
          ) : null}
          {location.notes ? <span className="block text-muted-foreground">{location.notes}</span> : null}
        </p>
      )}
    </div>
  );
}

/** Dates, addresses, payments and what the shop earns, for one booking. */
export function ShopRentalDetails({ reservation, feeRate }: { reservation: ShopReservation; feeRate: number }) {
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const plan = reservation.fulfillment;
  const { rental, keeps } = shopKeeps(reservation, feeRate);
  const courier = Number(reservation.total_price) - rental;
  const deposit = Number(reservation.deposit_amount ?? 0);
  const extras = (reservation.adjustments ?? []).filter((row) => row.status === "PAID");
  const extra = extras.reduce((sum, row) => sum + Number(row.amount), 0);
  const days = rentalDays(reservation);
  const byReceipt = reservation.checkout_method === "RECEIPT";
  const depositNote = deposit
    ? depositSentence(reservation.deposit_status, deposit, byReceipt ? "You" : "SnapCos", "SHOP")
    : null;
  const pickup = plan?.outbound_method === "PICKUP";
  const dropOff = plan?.return_method === "PICKUP";
  const over = ["CANCELLED", "REJECTED_BY_VENDOR"].includes(reservation.status);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-11">
      <div className="grid grid-cols-1 min-w-0 gap-6">
        {trip ? <DateTrio trip={trip} className="max-w-[470px]" /> : null}
        {plan ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Place
              title={pickup ? `${shortName(reservation.User?.name)} collects it from` : "Send it to"}
              location={plan.outbound_location_snapshot}
              own={pickup}
            />
            <Place
              title={dropOff ? "They bring it back to" : "The courier collects it from"}
              location={plan.return_location_snapshot}
              own={dropOff}
            />
          </div>
        ) : null}
        {plan?.outside_service_area && !pickup && !over ? (
          <p className="m-0 rounded-2xl bg-cream px-5 py-4 font-semibold">This address is outside where you deliver.</p>
        ) : null}
        {reservation.refunds?.map((refund) => (
          <p key={refund.id} className="m-0 rounded-2xl bg-tile px-5 py-4 font-semibold">
            {refundSentence(refund, "You", "SHOP")}{" "}
            {refund.proof_url ? (
              <a href={resolveApiAsset(refund.proof_url)} target="_blank" rel="noreferrer" className="font-bold underline">
                See your receipt
              </a>
            ) : null}
          </p>
        ))}
        {reservation.payments?.length ? (
          <div>
            <h2 className="m-0 mb-2 text-[23px]">What they paid</h2>
            <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0">
              {reservation.payments.map((payment) => {
                const label = paymentLabel(payment.status);
                return (
                  <li key={payment.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <strong>{formatPeso(Number(payment.amount))}</strong>
                    <StatusPill tone={label.tone}>{label.label}</StatusPill>
                    <span>{payment.provider === "PAYMONGO" ? "To SnapCos, with PayMongo" : "Straight to you"}</span>
                    {payment.proof_url ? (
                      <a href={resolveApiAsset(payment.proof_url)} target="_blank" rel="noreferrer" className="font-bold">
                        See the receipt
                      </a>
                    ) : null}
                    {payment.status === "REJECTED" && payment.notes ? (
                      <span className="basis-full text-muted-foreground">{payment.notes}</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
      <PayPanel title={over ? "The money" : `You keep ${formatPeso(keeps + extra * (1 - feeRate))}`}>
        <MoneyRows
          rows={[
            { label: days ? `${days} days` : "Rental", amount: rental },
            ...(extra ? [{ label: "Extra fee", amount: extra }] : []),
            ...(plan ? [{ label: "Courier, there and back", amount: courier }] : []),
            ...(deposit ? [{ label: "Deposit", amount: deposit }] : [])
          ]}
          total={amountPaid(reservation)}
          totalLabel="They pay"
        />
        {over ? null : (
          <p className="m-0 text-[15px] text-on-ink">
            {byReceipt
              ? `SnapCos's ${Math.round(feeRate * 100)}% is recorded on your earnings page.`
              : `SnapCos keeps ${Math.round(feeRate * 100)}% of the rental${extra ? " and extra fee" : ""}. The rest is yours once it's back.`}
          </p>
        )}
        {depositNote ? <p className="m-0 text-[15px] text-on-ink">{depositNote}</p> : null}
        <p className="m-0 text-[15px] text-on-ink">
          Booking {reservation.id}
          {byReceipt ? null : (
            <>
              .{" "}
              <Link href="/vendor/earnings" className="font-bold text-white">
                Your earnings
              </Link>
            </>
          )}
        </p>
      </PayPanel>
    </div>
  );
}
