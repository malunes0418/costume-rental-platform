"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { DateTrio } from "@/components/snap/DateTrio";
import { FourSnaps, snapsFor } from "@/components/snap/FourSnaps";
import { HeldPhoto } from "@/components/snap/HeldPhoto";
import { NoteDialog } from "@/components/snap/NoteDialog";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { Stage } from "@/components/snap/Stage";
import { StatusPill } from "@/components/snap/StatusPill";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Skeleton } from "@/components/ui/skeleton";
import { addressLine } from "@/lib/addresses";
import {
  adminGetReservation,
  adminMoveReservation,
  adminOpenDispute,
  type AdminReservation,
  type AdminRefund
} from "@/lib/admin";
import { resolveApiAsset } from "@/lib/assets";
import { amountPaid, canReportProblem, costumeOf, paymentLabel } from "@/lib/bookingStatus";
import { isOpenDispute } from "@/lib/disputes";
import type { LocationSnapshot } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { disputeLabel, refundStory, teamLabel, teamMoves } from "@/lib/teamDesk";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";
import { tripFromRange } from "@/lib/wearDate";

export default function TeamRentalPage() {
  const { id } = useParams<{ id: string }>();
  const rental = useLoaded(id, () => adminGetReservation(Number(id)));

  if (rental.data) return <TeamRental reservation={rental.data} reload={rental.reload} />;
  return (
    <>
      <Stage tone="ink" title={rental.failed ? `Booking ${id}` : "\u00a0"} />
      <main aria-busy={rental.loading} className="shell shell-narrow pb-16 pt-5">
        {rental.failed ? (
          <LoadFailure message="It may not exist, or the connection dropped." onRetry={rental.reload} />
        ) : (
          <Skeleton className="h-72 rounded-3xl" />
        )}
      </main>
    </>
  );
}

type PersonProps = {
  role: string;
  id?: number;
  /** Their own page, for shops. Renters don't have one the team can open. */
  href?: string;
  name?: string | null;
  email?: string | null;
  place?: LocationSnapshot | null;
};

function Person({ role, id, href, name, email, place }: PersonProps) {
  return (
    <div className="min-w-0 break-words">
      <h2 className="m-0 mb-1.5 text-[23px]">{role}</h2>
      {!id ? (
        "Gone"
      ) : href ? (
        <Link href={href} className="font-bold">
          {name || `User ${id}`}
        </Link>
      ) : (
        <strong>{name || `User ${id}`}</strong>
      )}
      {email ? <span className="block">{email}</span> : null}
      {place ? (
        <span className="block text-muted-foreground">
          {addressLine(place)}
          {place.phone_number ? `, ${place.phone_number}` : ""}
        </span>
      ) : null}
    </div>
  );
}

function TeamRental({ reservation, reload }: { reservation: AdminReservation; reload: () => void }) {
  const { run, refresh } = useTeam();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const costume = costumeOf(reservation);
  const name = costume?.name ?? "Costume";
  const renter = reservation.User?.name ?? "the renter";
  const shop = reservation.shop?.name ?? "the shop";
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const plan = reservation.fulfillment;
  const label = teamLabel(reservation);
  const disputed = Boolean(reservation.disputes?.some(isOpenDispute));
  const moves = teamMoves(reservation.status, disputed);
  const rental = (reservation.items ?? []).reduce((sum, item) => sum + Number(item.subtotal), 0);
  const deposit = Number(reservation.deposit_amount ?? 0);
  const extra = (reservation.adjustments ?? [])
    .filter((row) => row.status === "PAID")
    .reduce((sum, row) => sum + Number(row.amount), 0);
  const canOpen = canReportProblem(reservation) && !disputed;
  const refunds = (reservation.refunds ?? []).map(
    (refund): AdminRefund => ({
      ...refund,
      costume_name: name,
      renter: reservation.User ?? null,
      shop: reservation.shop,
      paymongo_payment_id: null
    })
  );

  return (
    <>
      <Stage
        tone="ink"
        title={name}
        lead={
          <span className="flex flex-wrap items-center gap-3">
            <StatusPill tone={label.tone}>{label.label}</StatusPill> Booking {reservation.id}
          </span>
        }
        aside={<HeldPhoto photo={mainPhoto(costume)} handClassName="text-coral" />}
      />
      <main className="shell shell-narrow grid grid-cols-1 gap-12 pb-16 pt-6">
        {reservation.disputes?.map((dispute) => (
          <Link
            key={dispute.id}
            href={`/admin/disputes/${dispute.id}`}
            className="flex flex-wrap items-center gap-3 rounded-2xl bg-cream px-5 py-4 font-bold"
          >
            {dispute.subject}
            <StatusPill tone={disputeLabel(dispute.status).tone}>{disputeLabel(dispute.status).label}</StatusPill>
          </Link>
        ))}
        <section>
          <h2 className="m-0 mb-5 text-[28px] sm:text-4xl">Four snaps</h2>
          <FourSnaps snaps={snapsFor(plan, trip)} names={{ RENTER: renter, SHOP: shop }} />
        </section>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-11">
          <div className="grid min-w-0 gap-7">
            {trip ? <DateTrio trip={trip} className="max-w-[470px]" /> : null}
            <div className="grid gap-6 sm:grid-cols-2">
              <Person
                role="Renter"
                id={reservation.User?.id}
                name={reservation.User?.name}
                email={reservation.User?.email}
                place={plan?.outbound_method === "DELIVERY" ? plan.outbound_location_snapshot : null}
              />
              <Person
                role="Shop"
                id={reservation.shop?.id}
                href={`/vendors/${reservation.shop?.id}`}
                name={shop}
                email={reservation.shop?.email}
              />
            </div>
            {refunds.length ? (
              <div>
                <h2 className="m-0 mb-2 text-[23px]">Refunds</h2>
                <ul className="m-0 grid list-none gap-2.5 p-0">
                  {refunds.map((refund) => {
                    const story = refundStory(refund);
                    return (
                      <li key={refund.id}>
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <strong>{formatPeso(refund.amount)}</strong>
                          <StatusPill tone={story.label.tone}>{story.label.label}</StatusPill>
                        </span>
                        <span className="text-muted-foreground">{story.news}</span>
                      </li>
                    );
                  })}
                </ul>
                <Link href="/admin/refunds" className="text-link">
                  Go to refunds
                </Link>
              </div>
            ) : null}
            {reservation.payments.length ? (
              <div>
                <h2 className="m-0 mb-2 text-[23px]">Payments</h2>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {reservation.payments.map((payment) => {
                    const status = paymentLabel(payment.status);
                    return (
                      <li key={payment.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <strong>{formatPeso(Number(payment.amount))}</strong>
                        <StatusPill tone={status.tone}>{status.label}</StatusPill>
                        <span>{payment.provider === "PAYMONGO" ? "PayMongo" : "Straight to the shop"}</span>
                        {payment.proof_url ? (
                          <a href={resolveApiAsset(payment.proof_url)} target="_blank" rel="noreferrer" className="text-link">
                            See the receipt
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
            {moves.length || canOpen ? (
              <div>
                <h2 className="m-0 mb-1 text-[23px]">Step in</h2>
                <p className="m-0 mb-3.5">Only when they can&apos;t do it themselves.</p>
                <div className="flex flex-wrap gap-2.5">
                  {moves.map((move) => (
                    <ConfirmButton
                      key={move.to}
                      variant={move.stops ? "destructive" : "secondary"}
                      disabled={busy}
                      title={`${move.label}?`}
                      description={move.sure}
                      confirmLabel={move.label}
                      destructive={move.stops}
                      onConfirm={async () => {
                        setBusy(true);
                        if (await run(() => adminMoveReservation(reservation.id, move.to), "Done.")) reload();
                        setBusy(false);
                      }}
                    >
                      {move.label}
                    </ConfirmButton>
                  ))}
                  {canOpen ? (
                    <button type="button" className="text-link border-0 bg-transparent" onClick={() => setOpening(true)}>
                      Open a dispute
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
          <PayPanel title="The money">
            <MoneyRows
              rows={[
                { label: "Rental", amount: rental },
                ...(extra ? [{ label: "Extra fee", amount: extra }] : []),
                { label: "Courier", amount: Number(reservation.total_price) - rental },
                ...(deposit ? [{ label: "Deposit", amount: deposit }] : [])
              ]}
              total={amountPaid(reservation)}
            />
            <p className="m-0 text-[15px] text-on-ink">
              {reservation.checkout_method === "RECEIPT"
                ? `${shop} takes this money and holds the deposit.`
                : "SnapCos takes this money through PayMongo and holds the deposit."}
            </p>
          </PayPanel>
        </div>
      </main>
      {opening ? (
        <NoteDialog
          title="Open a dispute"
          description={`${renter} and ${shop} will both see it. The deposit stays put until you decide.`}
          label="What's it about?"
          placeholder="A scratch on the left arm"
          submit="Open it"
          onClose={() => setOpening(false)}
          onSubmit={async (subject) => {
            const dispute = await adminOpenDispute(reservation.id, subject);
            refresh();
            router.push(`/admin/disputes/${dispute.id}`);
          }}
        />
      ) : null}
    </>
  );
}
