import { Op } from "sequelize";
import {
  assertNotSelf,
  isParticipant,
  keepCostumeTag,
  keepReservationTag,
  parseOpenConversationRequest,
  unreadCount
} from "../domain/conversationRules";
import { Conversation } from "../models/Conversation";
import { ConversationRead } from "../models/ConversationRead";
import { Costume } from "../models/Costume";
import { Message } from "../models/Message";
import { Reservation } from "../models/Reservation";
import { User } from "../models/User";

const MESSAGE_MAX_LENGTH = 2000;

function asNumber(value: unknown): number {
  return Number(value);
}

function asNumberOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toPlainRecord(value: object): Record<string, unknown> {
  if (typeof (value as { toJSON?: () => unknown }).toJSON === "function") {
    return { ...(value as { toJSON: () => Record<string, unknown> }).toJSON() };
  }
  return { ...value };
}

export type ConversationDto = {
  id: number;
  renter_user_id: number;
  vendor_user_id: number;
};

export type ConversationOpened = {
  conversation: ConversationDto;
  costume_id: number | null;
  reservation_id: number | null;
};

function toNumericConversation(conversation: Conversation): ConversationDto {
  const plain = toPlainRecord(conversation);
  return {
    ...plain,
    id: asNumber(plain.id ?? conversation.id),
    renter_user_id: asNumber(plain.renter_user_id ?? conversation.renter_user_id),
    vendor_user_id: asNumber(plain.vendor_user_id ?? conversation.vendor_user_id)
  } as ConversationDto;
}

function toNumericMessage(message: Message): Message {
  const plain = toPlainRecord(message);
  return {
    ...plain,
    id: asNumber(plain.id ?? message.id),
    conversation_id: asNumber(plain.conversation_id ?? message.conversation_id),
    sender_id: asNumber(plain.sender_id ?? message.sender_id),
    costume_id: asNumberOrNull(plain.costume_id ?? message.costume_id),
    reservation_id: asNumberOrNull(plain.reservation_id ?? message.reservation_id)
  } as Message;
}

export type InboxRow = {
  id: number;
  counterpart: { id: number; name: string | null };
  last_message: { id: number; content: string; created_at: Date; sender_id: number } | null;
  unread_count: number;
  updated_at: Date;
};

type ConversationWithParties = Conversation & {
  renter?: User;
  vendor?: User;
};

type ReservationItemWithCostume = {
  Costume?: { owner_id?: number | null } | null;
};

type ReservationWithItems = Reservation & {
  items?: ReservationItemWithCostume[];
};

export class ConversationService {
  onMessageCreated: ((payload: {
    conversationId: number;
    renterUserId: number;
    vendorUserId: number;
    message: Message;
    recipientUserId: number;
  }) => void) | null = null;

  onRead: ((payload: {
    conversationId: number;
    userId: number;
    unread_count: number;
  }) => void) | null = null;

  async open(userId: number, body: unknown): Promise<ConversationOpened> {
    const parsed = parseOpenConversationRequest(body);

    let renterUserId: number;
    let vendorUserId: number;
    let counterpartUserId: number;

    if (parsed.as === "renter") {
      if (!parsed.vendor_user_id) {
        throw new Error("vendor_user_id is required");
      }
      renterUserId = asNumber(userId);
      vendorUserId = asNumber(parsed.vendor_user_id);
      counterpartUserId = vendorUserId;
    } else {
      if (!parsed.renter_user_id) {
        throw new Error("renter_user_id is required");
      }
      vendorUserId = asNumber(userId);
      renterUserId = asNumber(parsed.renter_user_id);
      counterpartUserId = renterUserId;
      await this.assertVendorSharedBooking(vendorUserId, renterUserId, parsed.reservation_id);
    }

    assertNotSelf(renterUserId, vendorUserId);

    const counterpart = await User.findByPk(counterpartUserId);
    if (!counterpart) {
      throw new Error("User not found");
    }

    const [conversation] = await Conversation.findOrCreate({
      where: { renter_user_id: renterUserId, vendor_user_id: vendorUserId },
      defaults: { renter_user_id: renterUserId, vendor_user_id: vendorUserId }
    });

    return {
      conversation: toNumericConversation(conversation),
      costume_id: parsed.costume_id ?? null,
      reservation_id: parsed.reservation_id ?? null
    };
  }

  async listInbox(userId: number): Promise<InboxRow[]> {
    const conversations = await Conversation.findAll({
      where: {
        [Op.or]: [{ renter_user_id: userId }, { vendor_user_id: userId }]
      },
      order: [["updated_at", "DESC"]],
      include: [
        { model: User, as: "renter", attributes: ["id", "name"] },
        { model: User, as: "vendor", attributes: ["id", "name"] }
      ]
    });

    const rows: InboxRow[] = [];
    for (const conversation of conversations as ConversationWithParties[]) {
      const isRenter = Number(conversation.renter_user_id) === Number(userId);
      const counterpartId = isRenter ? conversation.vendor_user_id : conversation.renter_user_id;
      let counterpart = isRenter ? conversation.vendor : conversation.renter;
      if (!counterpart) {
        counterpart = (await User.findByPk(counterpartId)) ?? undefined;
      }

      const messages = await Message.findAll({
        where: { conversation_id: conversation.id },
        order: [["created_at", "ASC"]]
      });
      const read = await ConversationRead.findOne({
        where: { conversation_id: conversation.id, user_id: userId }
      });
      const last = messages[messages.length - 1] ?? null;

      rows.push({
        id: asNumber(conversation.id),
        counterpart: {
          id: asNumber(counterpart?.id ?? counterpartId),
          name: counterpart?.name ?? null
        },
        last_message: last
          ? {
              id: asNumber(last.id),
              content: last.content,
              created_at: last.created_at,
              sender_id: asNumber(last.sender_id)
            }
          : null,
        unread_count: unreadCount(
          messages.map((message) => ({
            id: asNumber(message.id),
            sender_id: asNumber(message.sender_id)
          })),
          asNumber(userId),
          asNumberOrNull(read?.last_read_message_id)
        ),
        updated_at: conversation.updated_at
      });
    }

    return rows;
  }

  async getForUser(conversationId: number, userId: number): Promise<Conversation> {
    const conversation = await Conversation.findByPk(conversationId);
    if (
      !conversation ||
      !isParticipant(
        {
          renter_user_id: asNumber(conversation.renter_user_id),
          vendor_user_id: asNumber(conversation.vendor_user_id)
        },
        asNumber(userId)
      )
    ) {
      throw new Error("Conversation not found");
    }
    return conversation;
  }

  async listMessages(conversationId: number, userId: number): Promise<Message[]> {
    await this.getForUser(conversationId, userId);
    const messages = await Message.findAll({
      where: { conversation_id: conversationId },
      order: [["created_at", "ASC"]]
    });
    return messages.map(toNumericMessage);
  }

  async send(
    conversationId: number,
    userId: number,
    data: { content: string; costume_id?: number; reservation_id?: number }
  ): Promise<Message> {
    const content = data.content?.trim() ?? "";
    if (!content) {
      throw new Error("Message cannot be empty");
    }
    if (content.length > MESSAGE_MAX_LENGTH) {
      throw new Error("Message is too long");
    }

    const conversation = await this.getForUser(conversationId, userId);
    const costumeId = await this.resolveCostumeTag(
      data.costume_id,
      asNumber(conversation.vendor_user_id)
    );
    const reservationId = await this.resolveReservationTag(
      data.reservation_id,
      asNumber(conversation.renter_user_id),
      asNumber(conversation.vendor_user_id)
    );

    const message = await Message.create({
      conversation_id: conversation.id,
      sender_id: userId,
      content,
      costume_id: costumeId,
      reservation_id: reservationId
    });

    conversation.updated_at = new Date();
    await conversation.save();

    const numericMessage = toNumericMessage(message);

    if (this.onMessageCreated) {
      const recipientUserId =
        asNumber(conversation.renter_user_id) === asNumber(userId)
          ? conversation.vendor_user_id
          : conversation.renter_user_id;
      this.onMessageCreated({
        conversationId: asNumber(conversation.id),
        renterUserId: asNumber(conversation.renter_user_id),
        vendorUserId: asNumber(conversation.vendor_user_id),
        message: numericMessage,
        recipientUserId: asNumber(recipientUserId)
      });
    }

    return numericMessage;
  }

  async markRead(conversationId: number, userId: number): Promise<{ unread_count: number }> {
    await this.getForUser(conversationId, userId);
    const latest = await Message.findOne({
      where: { conversation_id: conversationId },
      order: [["id", "DESC"]]
    });
    await ConversationRead.upsert({
      conversation_id: conversationId,
      user_id: userId,
      last_read_message_id: latest?.id ?? null
    });
    const unread_count = 0;
    this.onRead?.({
      conversationId: asNumber(conversationId),
      userId: asNumber(userId),
      unread_count
    });
    return { unread_count };
  }

  private async assertVendorSharedBooking(
    vendorUserId: number,
    renterUserId: number,
    reservationId: number | undefined
  ) {
    if (!reservationId) {
      throw new Error("Conversation not found");
    }
    const reservation = await this.loadReservationWithItems(reservationId);
    const ownsCostume = (reservation?.items ?? []).some(
      (item) => asNumber(item.Costume?.owner_id) === asNumber(vendorUserId)
    );
    if (!reservation || !ownsCostume || asNumber(reservation.user_id) !== asNumber(renterUserId)) {
      throw new Error("Conversation not found");
    }
  }

  private async loadReservationWithItems(
    reservationId: number
  ): Promise<ReservationWithItems | null> {
    return (await Reservation.findByPk(reservationId, {
      include: [
        {
          association: "items",
          include: [{ model: Costume, attributes: ["id", "owner_id"] }]
        }
      ]
    })) as ReservationWithItems | null;
  }

  private async resolveCostumeTag(
    costumeId: number | undefined,
    vendorUserId: number
  ): Promise<number | null> {
    if (!costumeId) return null;
    const costume = await Costume.findByPk(costumeId);
    const tag =
      costume && costume.owner_id != null ? { owner_id: asNumber(costume.owner_id) } : null;
    return keepCostumeTag(tag, asNumber(vendorUserId)) ? costumeId : null;
  }

  private async resolveReservationTag(
    reservationId: number | undefined,
    renterUserId: number,
    vendorUserId: number
  ): Promise<number | null> {
    if (!reservationId) return null;
    const reservation = await this.loadReservationWithItems(reservationId);

    const vendor_owner_ids = (reservation?.items ?? [])
      .map((item) => asNumber(item.Costume?.owner_id))
      .filter((id) => Number.isFinite(id));

    const tag = reservation
      ? { user_id: asNumber(reservation.user_id), vendor_owner_ids }
      : null;
    return keepReservationTag(tag, asNumber(renterUserId), asNumber(vendorUserId))
      ? reservationId
      : null;
  }
}
