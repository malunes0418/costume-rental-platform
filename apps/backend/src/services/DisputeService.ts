import { Op, type WhereOptions } from "sequelize";
import { Dispute, type DisputeStatus } from "../models/Dispute";
import { DisputeMessage } from "../models/DisputeMessage";
import { Reservation } from "../models/Reservation";
import { User } from "../models/User";
import { getPagination } from "../utils/pagination";
import { bookingDisputeService } from "./disputes/bookingDisputeSingleton";
import { adminAuditService } from "./AdminAuditService";

const DISPUTE_STATUSES: DisputeStatus[] = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];

function isDisputeStatus(value: string): value is DisputeStatus {
  return DISPUTE_STATUSES.includes(value as DisputeStatus);
}

const OPEN_STATUSES: DisputeStatus[] = ["OPEN", "IN_REVIEW"];

export type DisputeListQuery = {
  status?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

function presentInQueue(dispute: Dispute) {
  const { reservation, ...rest } = dispute.toJSON() as any;
  const costume = reservation?.items?.[0]?.Costume;
  const shop = costume?.owner;
  const renterId = Number(reservation?.User?.id);
  return {
    id: rest.id,
    reservation_id: rest.reservation_id,
    subject: rest.subject,
    status: rest.status,
    created_at: rest.created_at,
    decided_at: rest.decided_at,
    opened_by:
      Number(rest.opened_by) === renterId ? "RENTER" : Number(rest.opened_by) === Number(shop?.id) ? "SHOP" : "SNAPCOS",
    renter: reservation?.User?.name ?? null,
    shop: shop ? shop.VendorProfile?.business_name || shop.name : null,
    costume: costume ? { id: costume.id, name: costume.name, CostumeImages: costume.CostumeImages ?? [] } : null,
    deposit_amount: Number(reservation?.deposit_amount ?? 0)
  };
}

export class DisputeService {
  async list(query: DisputeListQuery = {}) {
    const where: WhereOptions = {};
    if (query.status && query.status !== "ALL") {
      if (!isDisputeStatus(query.status)) throw new Error("Invalid dispute status filter");
      Object.assign(where, { status: query.status });
    } else if (!query.status) {
      Object.assign(where, { status: { [Op.in]: OPEN_STATUSES } });
    }
    if (query.q) {
      Object.assign(where, {
        [Op.or]: [
          { subject: { [Op.like]: `%${query.q}%` } },
          { resolution_note: { [Op.like]: `%${query.q}%` } }
        ]
      });
    }

    const { offset, limit, page, pageSize } = getPagination(query.page, query.pageSize);
    const { rows, count } = await Dispute.findAndCountAll({
      where,
      include: [
        {
          model: Reservation,
          as: "reservation",
          attributes: ["id", "status", "start_date", "end_date", "deposit_amount"],
          include: [
            { model: User, attributes: ["id", "name"] },
            {
              association: "items",
              attributes: ["id"],
              include: [
                {
                  association: "Costume",
                  attributes: ["id", "name"],
                  include: ["CostumeImages", { association: "owner", attributes: ["id", "name"], include: ["VendorProfile"] }]
                }
              ]
            }
          ]
        }
      ],
      offset,
      limit,
      order: [["created_at", "DESC"]],
      distinct: true
    });

    return { data: rows.map(presentInQueue), page, pageSize, total: count };
  }

  getById(id: number) {
    return bookingDisputeService.view(id, "SNAPCOS");
  }

  async create(
    input: {
      reservation_id: number;
      subject: string;
      against_user_id?: number | null;
      initial_message?: string;
    },
    actorId: number
  ) {
    if (!input.subject?.trim()) throw new Error("Subject is required");
    const reservation = await Reservation.findByPk(input.reservation_id);
    if (!reservation) throw new Error("Reservation not found");

    if (input.against_user_id) {
      const against = await User.findByPk(input.against_user_id);
      if (!against) throw new Error("Against user not found");
    }

    const dispute = await Dispute.create({
      reservation_id: input.reservation_id,
      opened_by: actorId,
      against_user_id: input.against_user_id || null,
      subject: input.subject.trim(),
      status: "OPEN"
    });

    if (input.initial_message?.trim()) {
      await DisputeMessage.create({
        dispute_id: dispute.id,
        author_id: actorId,
        body: input.initial_message.trim(),
        is_internal: true
      });
    }

    await adminAuditService.record({
      actorId,
      action: "dispute.create",
      entityType: "dispute",
      entityId: dispute.id,
      after: {
        reservation_id: dispute.reservation_id,
        subject: dispute.subject,
        status: dispute.status,
        against_user_id: dispute.against_user_id
      }
    });

    return this.getById(dispute.id);
  }

  async updateStatus(
    id: number,
    status: string,
    actorId: number,
    resolutionNote?: string
  ) {
    if (!isDisputeStatus(status)) throw new Error("Invalid dispute status");
    const dispute = await Dispute.findByPk(id);
    if (!dispute) throw new Error("Dispute not found");
    if (dispute.decided_at) throw new Error("This dispute has been decided, so it can't be reopened");

    const before = { status: dispute.status, resolution_note: dispute.resolution_note };
    dispute.status = status;
    if (resolutionNote !== undefined) {
      dispute.resolution_note = resolutionNote.trim() || null;
    }
    dispute.updated_at = new Date();
    await dispute.save();

    await adminAuditService.record({
      actorId,
      action: "dispute.status_update",
      entityType: "dispute",
      entityId: dispute.id,
      before,
      after: { status: dispute.status, resolution_note: dispute.resolution_note },
      reason: resolutionNote
    });

    return this.getById(dispute.id);
  }

  async countOpen() {
    return Dispute.count({ where: { status: { [Op.in]: OPEN_STATUSES } } });
  }
}

export const disputeService = new DisputeService();
