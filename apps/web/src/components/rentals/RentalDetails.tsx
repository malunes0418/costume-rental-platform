import { DateTrio } from "@/components/snap/DateTrio";
import { RefundNote } from "@/components/rentals/RefundNote";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { StatusPill } from "@/components/snap/StatusPill";
import type { Payment, ReservationWithItems } from "@/lib/account";
import { addressLine } from "@/lib/addresses";
import { resolveApiAsset } from "@/lib/assets";
import { amountPaid, costumeOf, depositSentence, paymentLabel, paymentsFor } from "@/lib/bookingStatus";
import { rentalDays } from "@/lib/cart";
import { formatPeso } from "@/lib/money";
import { shopName } from "@/lib/shop";
import { tripFromRange } from "@/lib/wearDate";

type RentalDetailsProps = { reservation: ReservationWithItems; payments: Payment[]; onChanged: () => void };

/** Dates, address and every peso, for one booking. */
export function RentalDetails({ reservation, payments, onChanged }: RentalDetailsProps) {
  const costume = costumeOf(reservation);
  const shop = shopName(costume);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const plan = reservation.fulfillment;
  const courier = Number(plan?.outbound_fee ?? 0) + Number(plan?.return_fee ?? 0);
  const deposit = Number(reservation.deposit_amount ?? 0);
  const extras = (reservation.adjustments ?? []).filter((adjustment) => adjustment.status === "PAID");
  const mine = paymentsFor(reservation.id, payments);
  const days = rentalDays(reservation);
  const holder = reservation.checkout_method === "RECEIPT" ? shop : "SnapCos";
  const depositNote = deposit ? depositSentence(reservation.deposit_status, deposit, holder) : null;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-11">
      <div className="grid grid-cols-1 min-w-0 gap-6">
        {trip ? <DateTrio trip={trip} className="max-w-[470px]" /> : null}
        {plan ? (
          <div>
            <h2 className="m-0 mb-1.5 text-[23px]">{plan.outbound_method === "PICKUP" ? "Collect it from" : "It goes to"}</h2>
            <p className="m-0">
              {plan.outbound_location_snapshot ? addressLine(plan.outbound_location_snapshot) : shop}
              {plan.outbound_location_snapshot?.notes ? <span className="block">{plan.outbound_location_snapshot.notes}</span> : null}
            </p>
            <h2 className="m-0 mb-1.5 mt-4 text-[23px]">{plan.return_method === "PICKUP" ? "Bring it back to" : "The courier collects it from"}</h2>
            <p className="m-0">{plan.return_location_snapshot ? addressLine(plan.return_location_snapshot) : shop}</p>
          </div>
        ) : null}
        {reservation.refunds?.map((refund) => (
          <RefundNote key={refund.id} refund={refund} shop={shop} onChanged={onChanged} />
        ))}
        {mine.length ? (
          <div>
            <h2 className="m-0 mb-2 text-[23px]">Payments</h2>
            <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0">
              {mine.map((payment) => {
                const label = paymentLabel(payment.status);
                return (
                  <li key={payment.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <strong>{formatPeso(Number(payment.amount))}</strong>
                    <StatusPill tone={label.tone}>{label.label}</StatusPill>
                    <span className="min-w-0">{payment.provider === "PAYMONGO" ? "PayMongo" : `Receipt to ${shop}`}</span>
                    {payment.proof_url ? (
                      <a href={resolveApiAsset(payment.proof_url)} target="_blank" rel="noreferrer" className="font-bold">
                        See it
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
      <PayPanel title="The money">
        <MoneyRows
          rows={[
            { label: days ? `${days} days` : "Rental", amount: Number(reservation.total_price) - courier },
            { label: "Courier, there and back", amount: courier },
            ...extras.map((extra) => ({ label: "Extra", amount: Number(extra.amount) })),
            ...(deposit ? [{ label: "Deposit", amount: deposit }] : [])
          ]}
          total={amountPaid(reservation)}
        />
        {depositNote ? <p className="m-0 text-[15px] text-on-ink">{depositNote}</p> : null}
        <p className="m-0 text-[15px] text-on-ink">Booking {reservation.id}</p>
      </PayPanel>
    </div>
  );
}
