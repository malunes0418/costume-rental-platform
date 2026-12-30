import { Op, type Transaction } from "sequelize";
import { sequelize } from "../../config/db";
import { roundMoney } from "../../domain/bookingMoney";
import { presentFulfillmentHandoffProofs } from "../../domain/handoffProofs";
import { deriveVendorReservationStatus, type ReservationStatus } from "../../domain/reservationLifecycle";
import { Dispute, type DisputeStatus } from "../../models/Dispute";
import { DisputeMessage } from "../../models/DisputeMessage";
import type { Refund } from "../../models/Refund";
import { Reservation } from "../../models/Reservation";
import { User } from "../../models/User";
import { VendorProfile } from "../../models/VendorProfile";
import { adminAuditService } from "../AdminAuditService";
import type { NotificationService } from "../NotificationService";
import type { PayoutService } from "../PayoutService";
import type { RefundService } from "../refunds/RefundService";
import { shopIdForReservation } from "../reservationOwner";

export const OPEN_DISPUTE_STATUSES: DisputeStatus[] = ["OPEN", "IN_REVIEW"];
/** From dispatch until the shop accepts the return. */
export const DISPUTABLE_STATUSES: ReservationStatus[] = ["DELIVERY_SCHEDULED", "WITH_RENTER", "RETURN_PENDING", "RETURNED"];
const MAX_MESSAGE = 4000;

type Side = "RENTER" | "SHOP" | "SNAPCOS";

export interface DisputeDecision {
  deposit_to_shop?: number;
  rental_refund?: number;
  note?: string;
  /** Closes the booking now, for example when the costume never came back. A returned booking always closes. */
  end_booking?: boolean;
}

export async function assertNoOpenDispute(reservationId: number, transaction?: Transaction) {
  const open = await Dispute.count({
    where: { reservation_id: reservationId, status: { [Op.in]: OPEN_DISPUTE_STATUSES } },
    transaction
  });
  if (open) throw new Error("There is an open problem on this booking. SnapCos has to settle it first.");
}

function readMessage(value: unknown, whenEmpty: string) {
  const text = String(value ?? "").trim();
  if (!text) throw new Error(whenEmpty);
  if (text.length > MAX_MESSAGE) throw new Error(`Keep it under ${MAX_MESSAGE.toLocaleString("en")} characters`);
  return text;
}

function readAmount(value: unknown, max: number, label: string) {
  const amount = roundMoney(Number(value ?? 0));
  if (!Number.isFinite(amount) || amount < 0) throw new Error(`${label} must be zero or more`);
  if (amount > max) throw new Error(`${label} can't be more than ₱${max.toLocaleString("en-PH")}`);
  return amount;
}

export class BookingDisputeService {
  constructor(
    private refunds: Pick<RefundService, "planDepositRefund" | "planRentalRefund" | "deliver">,
    private notifications: Pick<NotificationService, "create" | "createForAdmin">,
    private payouts: Pick<PayoutService, "syncEligibleEntries">
  ) {}

  async open(userId: number, reservationId: number, message: unknown) {
    const text = readMessage(message, "Tell us what's wrong");
    const { side, renterId, shopId } = await this.sides(userId, reservationId);

    const dispute = await sequelize.transaction(async (transaction) => {
      const reservation = await Reservation.findByPk(reservationId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!reservation || !DISPUTABLE_STATUSES.includes(reservation.status)) {
        throw new Error("You can report a problem from when the costume is sent until its return is accepted");
      }
      await assertNoOpenDispute(reservationId, transaction);
      const created = await Dispute.create(
        {
          reservation_id: reservationId,
          opened_by: userId,
          against_user_id: side === "RENTER" ? shopId : renterId,
          subject: side === "RENTER" ? "Something is wrong with the costume" : "The costume came back damaged",
          status: "OPEN"
        },
        { transaction }
      );
      await DisputeMessage.create({ dispute_id: created.id, author_id: userId, body: text }, { transaction });
      return created;
    });

    await this.notifications.create(
      side === "RENTER" ? shopId : renterId,
      "DISPUTE_OPENED",
      "A problem was reported",
      `${side === "RENTER" ? "The renter" : "The shop"} reported a problem with booking #${reservationId}. Open the booking to tell us your side.`
    );
    await this.notifications.createForAdmin(
      "DISPUTE_OPENED",
      "New dispute",
      `${side === "RENTER" ? "A renter" : "A shop"} reported a problem with booking #${reservationId}.`
    );
    return this.view(dispute.id, side);
  }

  async listForReservation(viewer: { id: number; role: string }, reservationId: number) {
    const side = viewer.role === "ADMIN" ? "SNAPCOS" : (await this.sides(viewer.id, reservationId)).side;
    const disputes = await Dispute.findAll({
      where: { reservation_id: reservationId },
      attributes: ["id"],
      order: [["created_at", "DESC"]]
    });
    return Promise.all(disputes.map((dispute) => this.view(dispute.id, side)));
  }

  async reply(viewer: { id: number; role: string }, disputeId: number, message: unknown, internal = false) {
    const text = readMessage(message, "Write a message first");
    const dispute = await Dispute.findByPk(disputeId);
    if (!dispute) throw new Error("Dispute not found");
    const isTeam = viewer.role === "ADMIN";
    const shopId = await shopIdForReservation(dispute.reservation_id);
    const reservation = await Reservation.findByPk(dispute.reservation_id, { attributes: ["user_id"] });
    const people = [Number(reservation?.user_id), Number(shopId)].filter(Boolean);
    if (!isTeam && !people.includes(Number(viewer.id))) throw new Error("Dispute not found");
    if (!OPEN_DISPUTE_STATUSES.includes(dispute.status) && !(isTeam && internal)) {
      throw new Error("This problem has been settled, so it can't take new messages");
    }

    const created = await DisputeMessage.create({
      dispute_id: disputeId,
      author_id: viewer.id,
      body: text,
      is_internal: isTeam && internal
    });
    if (isTeam) {
      await adminAuditService.record({
        actorId: viewer.id,
        action: "dispute.message_add",
        entityType: "dispute",
        entityId: disputeId,
        after: { message_id: created.id, is_internal: created.is_internal },
        metadata: { body_preview: text.slice(0, 120) }
      });
    }
    if (!created.is_internal) {
      for (const personId of people.filter((id) => id !== Number(viewer.id))) {
        await this.notifications.create(
          personId,
          "DISPUTE_MESSAGE",
          "New message about a problem",
          `There's a new message about booking #${dispute.reservation_id}.`
        );
      }
    }
    return this.view(disputeId, isTeam ? "SNAPCOS" : Number(viewer.id) === people[0] ? "RENTER" : "SHOP");
  }

  /** The team's decision. It moves the money, closes the booking when the costume is back, and tells both sides. */
  async decide(actorId: number, disputeId: number, decision: DisputeDecision) {
    const note = readMessage(decision.note, "Write what you decided and why. Both sides will see it.");

    const result = await sequelize.transaction(async (transaction) => {
      const found = await Dispute.findByPk(disputeId, { transaction });
      if (!found) throw new Error("Dispute not found");
      const reservation = await Reservation.findByPk(found.reservation_id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      const dispute = await Dispute.findByPk(disputeId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!reservation || !dispute) throw new Error("Dispute not found");
      if (!OPEN_DISPUTE_STATUSES.includes(dispute.status)) throw new Error("This problem has already been settled");

      const endsBooking = reservation.status === "RETURNED" || Boolean(decision.end_booking);
      if (endsBooking && !["WITH_RENTER", "RETURN_PENDING", "RETURNED"].includes(reservation.status)) {
        throw new Error("The renter doesn't have the costume, so cancel the booking to refund everything instead");
      }
      const heldDeposit = reservation.deposit_status === "HELD" ? Number(reservation.deposit_amount) : 0;
      const depositToShop = readAmount(decision.deposit_to_shop, heldDeposit, "The shop's share of the deposit");
      if (depositToShop > 0 && !endsBooking) {
        throw new Error("The deposit is decided when the booking ends");
      }
      const rentalRefund = readAmount(decision.rental_refund, Number(reservation.total_price), "The rental refund");

      const context = { reason: "DISPUTE_DECISION" as const, actorId };
      const refunds: Refund[] = await this.refunds.planRentalRefund(
        reservation,
        { ...context, amount: rentalRefund },
        transaction
      );
      if (endsBooking) {
        refunds.push(
          ...(await this.refunds.planDepositRefund(
            reservation,
            { ...context, amount: roundMoney(heldDeposit - depositToShop) },
            transaction
          ))
        );
        reservation.status = "COMPLETED";
        reservation.vendor_status = deriveVendorReservationStatus("COMPLETED", reservation.vendor_status);
        await reservation.save({ transaction });
      }

      await dispute.update(
        {
          status: "RESOLVED",
          resolution_note: note,
          deposit_to_shop: endsBooking ? depositToShop : null,
          rental_refund: rentalRefund,
          decided_by: actorId,
          decided_at: new Date(),
          updated_at: new Date()
        },
        { transaction }
      );
      return { reservation, refunds, depositToShop, rentalRefund, endsBooking };
    });

    await this.refunds.deliver(result.refunds);
    if (result.endsBooking) await this.payouts.syncEligibleEntries();
    await adminAuditService.record({
      actorId,
      action: "dispute.decide",
      entityType: "dispute",
      entityId: disputeId,
      after: {
        deposit_to_shop: result.depositToShop,
        rental_refund: result.rentalRefund,
        booking_ended: result.endsBooking
      },
      reason: note
    });
    const shopId = await shopIdForReservation(result.reservation.id);
    for (const personId of [result.reservation.user_id, shopId]) {
      if (!personId) continue;
      await this.notifications.create(
        personId,
        "DISPUTE_DECIDED",
        "SnapCos made a decision",
        `About booking #${result.reservation.id}: ${note}`
      );
    }
    return this.view(disputeId, "SNAPCOS");
  }

  /** Emails, team names and team-only notes never leave SnapCos. */
  async view(disputeId: number, viewer: Side) {
    const dispute = await Dispute.findByPk(disputeId, {
      include: [
        {
          model: DisputeMessage,
          as: "messages",
          separate: true,
          order: [["created_at", "ASC"], ["id", "ASC"]],
          ...(viewer === "SNAPCOS" ? {} : { where: { is_internal: false } })
        },
        {
          model: Reservation,
          as: "reservation",
          include: [
            { association: "fulfillment" },
            { association: "refunds" },
            { association: "items", include: [{ association: "Costume", attributes: ["id", "name", "owner_id"], include: ["CostumeImages"] }] }
          ]
        }
      ]
    });
    if (!dispute) throw new Error("Dispute not found");
    const { reservation, messages, ...rest } = dispute.toJSON() as any;
    const costume = reservation.items?.[0]?.Costume ?? null;
    const [renter, shop, profile] = await Promise.all([
      User.findByPk(reservation.user_id, { attributes: ["id", "name"] }),
      costume ? User.findByPk(costume.owner_id, { attributes: ["id", "name"] }) : null,
      costume ? VendorProfile.findOne({ where: { user_id: costume.owner_id }, attributes: ["business_name"] }) : null
    ]);
    const shopName = profile?.business_name || shop?.name || "The shop";
    const sideOf = (userId: number | string): Side =>
      Number(userId) === Number(renter?.id) ? "RENTER" : Number(userId) === Number(shop?.id) ? "SHOP" : "SNAPCOS";
    const nameOf = { RENTER: renter?.name || "The renter", SHOP: shopName, SNAPCOS: "SnapCos" };
    const proofs = presentFulfillmentHandoffProofs(reservation.id, reservation.fulfillment) as any;

    return {
      id: rest.id,
      reservation_id: rest.reservation_id,
      subject: rest.subject,
      status: rest.status,
      opened_by: sideOf(rest.opened_by),
      created_at: rest.created_at,
      resolution_note: rest.decided_at || viewer === "SNAPCOS" ? rest.resolution_note : null,
      deposit_to_shop: rest.deposit_to_shop === null ? null : Number(rest.deposit_to_shop),
      rental_refund: rest.rental_refund === null ? null : Number(rest.rental_refund),
      decided_at: rest.decided_at,
      renter: { id: renter?.id ?? null, name: nameOf.RENTER },
      shop: { id: shop?.id ?? null, name: shopName },
      costume: costume ? { id: costume.id, name: costume.name, images: costume.CostumeImages ?? [] } : null,
      booking: {
        id: reservation.id,
        status: reservation.status,
        start_date: reservation.start_date,
        end_date: reservation.end_date,
        total_price: Number(reservation.total_price),
        deposit_amount: Number(reservation.deposit_amount),
        deposit_status: reservation.deposit_status,
        checkout_method: reservation.checkout_method
      },
      photos: [
        { type: "outbound_dispatch", by: "SHOP", url: proofs?.outbound_dispatch_proof_url, at: proofs?.outbound_dispatched_at },
        { type: "renter_received", by: "RENTER", url: proofs?.renter_received_proof_url, at: proofs?.renter_received_at },
        { type: "return_initiated", by: "RENTER", url: proofs?.return_initiated_proof_url, at: proofs?.return_initiated_at },
        { type: "vendor_return", by: "SHOP", url: proofs?.vendor_return_proof_url, at: proofs?.vendor_return_received_at }
      ].map((photo) => ({ ...photo, url: photo.url ?? null, at: photo.at ?? null })),
      messages: (messages ?? []).map((message: any) => {
        const side = sideOf(message.author_id);
        return {
          id: message.id,
          side,
          author_name: nameOf[side],
          body: message.body,
          created_at: message.created_at,
          ...(viewer === "SNAPCOS" ? { is_internal: Boolean(message.is_internal), author_id: message.author_id } : {})
        };
      })
    };
  }

  private async sides(userId: number, reservationId: number) {
    const reservation = await Reservation.findByPk(reservationId, { attributes: ["id", "user_id"] });
    const shopId = reservation ? await shopIdForReservation(reservationId) : null;
    const renterId = Number(reservation?.user_id);
    if (!reservation || !shopId || (Number(userId) !== renterId && Number(userId) !== shopId)) {
      throw new Error("Reservation not found");
    }
    return { side: (Number(userId) === renterId ? "RENTER" : "SHOP") as "RENTER" | "SHOP", renterId, shopId };
  }
}
