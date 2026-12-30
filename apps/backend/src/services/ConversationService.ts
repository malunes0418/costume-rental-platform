import { Op } from "sequelize";
import {
  assertNotSelf,
  isParticipant,
  isPublicCostumeListing,
  keepCostumeTag,
  keepReservationTag,
  parseOpenConversationRequest,
  preferExistingOrFirstCostumeId,
  requireCostumeId,
  toCostumeSummary,
  toCounterpart,
  unreadCount,
  vendorHasCostumeOnReservation,
  vendorOwnedCostumeIds,
  type ConversationCostumeSummary,
  type ConversationCounterpart,
  type CostumeForSummary,
  type CostumeImageForSummary,
  type ExistingCostumeConversation
} from "../domain/conversationRules";
import { Conversation } from "../models/Conversation";
import { ConversationRead } from "../models/ConversationRead";
import { Costume } from "../models/Costume";
import { CostumeImage } from "../models/CostumeImage";
import { Message } from "../models/Message";
import { Reservation } from "../models/Reservation";
import { User } from "../models/User";
import { VendorProfile } from "../models/VendorProfile";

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
  costume_id: number | null;
};

export type ConversationOpened = {
  conversation: ConversationDto;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
  costume_id: number | null;
  reservation_id: number | null;
};

export type ConversationHeader = {
  conversation: ConversationDto;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
};

function toNumericConversation(conversation: Conversation): ConversationDto {
  const plain = toPlainRecord(conversation);
  return {
    id: asNumber(plain.id ?? conversation.id),
    renter_user_id: asNumber(plain.renter_user_id ?? conversation.renter_user_id),
    vendor_user_id: asNumber(plain.vendor_user_id ?? conversation.vendor_user_id),
    costume_id: asNumberOrNull(plain.costume_id ?? conversation.costume_id)
  };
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
  costume_id: number | null;
  costume: ConversationCostumeSummary | null;
  counterpart: ConversationCounterpart;
  last_message: { id: number; content: string; created_at: Date; sender_id: number } | null;
  unread_count: number;
  updated_at: Date;
};

const COUNTERPART_ATTRIBUTES = ["id", "name", "avatar_url", "last_active_at"] as const;
const SHOP_NAME = { model: VendorProfile, attributes: ["business_name"], required: false };

type CostumeWithImages = CostumeForSummary & {
  owner_id?: number | string | null;
  CostumeImages?: CostumeImageForSummary[];
};

type ConversationWithParties = Conversation & {
  renter?: User;
  vendor?: User;
  costume?: CostumeWithImages | null;
};

type ReservationItemWithCostume = {
  costume_id?: number | null;
  Costume?: { id?: number | null; owner_id?: number | null } | null;
};

type ReservationWithItems = Reservation & {
  items?: ReservationItemWithCostume[];
};

type PresenceReader = {
  isOnline(userId: number): boolean;
};

export class ConversationService {
  constructor(private readonly presence: PresenceReader = { isOnline: () => false }) {}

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
      if (!parsed.reservation_id) {
        throw new Error("Conversation not found");
      }
    }

    if (parsed.reservation_id) {
      await this.assertVendorSharedBooking(vendorUserId, renterUserId, parsed.reservation_id);
    }

    const costumeId = await this.resolveOpenCostumeId(
      parsed.costume_id,
      parsed.reservation_id,
      renterUserId,
      vendorUserId
    );

    assertNotSelf(renterUserId, vendorUserId);

    const counterpart = await User.findByPk(counterpartUserId, {
      attributes: [...COUNTERPART_ATTRIBUTES],
      include: [SHOP_NAME]
    });
    if (!counterpart) {
      throw new Error("User not found");
    }

    const requirePublic = parsed.as === "renter" && !parsed.reservation_id;
    const costume = await this.requireVendorOwnedCostume(costumeId, vendorUserId, {
      requirePublic
    });

    const [conversation] = await Conversation.findOrCreate({
      where: {
        renter_user_id: renterUserId,
        vendor_user_id: vendorUserId,
        costume_id: costumeId
      },
      defaults: {
        renter_user_id: renterUserId,
        vendor_user_id: vendorUserId,
        costume_id: costumeId
      }
    });

    const profileType = parsed.as === "renter" ? "vendor" : "renter";
    return {
      conversation: toNumericConversation(conversation),
      costume: this.summaryFromCostume(costume),
      counterpart: this.toCounterpartWithPresence(counterpart, counterpartUserId, profileType),
      costume_id: costumeId,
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
        { model: User, as: "renter", attributes: [...COUNTERPART_ATTRIBUTES] },
        { model: User, as: "vendor", attributes: [...COUNTERPART_ATTRIBUTES], include: [SHOP_NAME] },
        { model: Costume, as: "costume", include: [{ model: CostumeImage }] }
      ]
    });

    const rows: InboxRow[] = [];
    for (const conversation of conversations as ConversationWithParties[]) {
      const isRenter = Number(conversation.renter_user_id) === Number(userId);
      const counterpartId = isRenter ? conversation.vendor_user_id : conversation.renter_user_id;
      let counterpart = isRenter ? conversation.vendor : conversation.renter;
      if (!counterpart) {
        counterpart =
          ((await User.findByPk(counterpartId, {
            attributes: [...COUNTERPART_ATTRIBUTES],
            include: [SHOP_NAME]
          })) as User | null) ?? undefined;
      }

      const messages = await Message.findAll({
        where: { conversation_id: conversation.id },
        order: [["created_at", "ASC"]]
      });
      const read = await ConversationRead.findOne({
        where: { conversation_id: conversation.id, user_id: userId }
      });
      const last = messages[messages.length - 1] ?? null;
      const costumeId = asNumberOrNull(conversation.costume_id);

      rows.push({
        id: asNumber(conversation.id),
        costume_id: costumeId,
        costume: this.summaryFromCostume(conversation.costume ?? null),
        counterpart: this.toCounterpartWithPresence(
          counterpart,
          asNumber(counterpartId),
          isRenter ? "vendor" : "renter"
        ),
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

  async listCounterpartIds(userId: number): Promise<number[]> {
    const me = Number(userId);
    const conversations = await Conversation.findAll({
      where: {
        [Op.or]: [{ renter_user_id: me }, { vendor_user_id: me }]
      },
      attributes: ["renter_user_id", "vendor_user_id"]
    });
    const ids = new Set<number>();
    for (const conversation of conversations) {
      const renter = Number(conversation.renter_user_id);
      const vendor = Number(conversation.vendor_user_id);
      if (renter === me && Number.isFinite(vendor)) ids.add(vendor);
      else if (vendor === me && Number.isFinite(renter)) ids.add(renter);
    }
    return [...ids];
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

  async getHeaderForUser(conversationId: number, userId: number): Promise<ConversationHeader> {
    const conversation = await this.getForUser(conversationId, userId);
    const isRenter = asNumber(conversation.renter_user_id) === asNumber(userId);
    const counterpartId = isRenter ? conversation.vendor_user_id : conversation.renter_user_id;
    const counterpart = await User.findByPk(counterpartId, {
      attributes: [...COUNTERPART_ATTRIBUTES],
      include: [SHOP_NAME]
    });
    const costume = await this.loadCostumeSummary(asNumberOrNull(conversation.costume_id));
    return {
      conversation: toNumericConversation(conversation),
      costume,
      counterpart: this.toCounterpartWithPresence(
        counterpart,
        asNumber(counterpartId),
        isRenter ? "vendor" : "renter"
      )
    };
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

  private toCounterpartWithPresence(
    user: Parameters<typeof toCounterpart>[0],
    fallbackId: number,
    profileType: "vendor" | "renter"
  ): ConversationCounterpart {
    const id = Number(user?.id ?? fallbackId);
    return toCounterpart(user, fallbackId, profileType, this.presence.isOnline(id));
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

  private async assertVendorCostumeOnReservation(
    vendorUserId: number,
    renterUserId: number,
    reservationId: number | undefined,
    costumeId: number
  ) {
    if (!reservationId) {
      throw new Error("Conversation not found");
    }
    const reservation = await this.loadReservationWithItems(reservationId);
    if (
      !vendorHasCostumeOnReservation(
        reservation
          ? { user_id: asNumber(reservation.user_id), items: reservation.items }
          : null,
        asNumber(renterUserId),
        asNumber(vendorUserId),
        costumeId
      )
    ) {
      throw new Error("Conversation not found");
    }
  }

  private async resolveOpenCostumeId(
    explicitCostumeId: number | undefined,
    reservationId: number | undefined,
    renterUserId: number,
    vendorUserId: number
  ): Promise<number> {
    if (explicitCostumeId) {
      if (reservationId) {
        await this.assertVendorCostumeOnReservation(
          vendorUserId,
          renterUserId,
          reservationId,
          explicitCostumeId
        );
      }
      return requireCostumeId(explicitCostumeId);
    }
    if (!reservationId) {
      return requireCostumeId(explicitCostumeId);
    }
    const inferred = await this.inferCostumeIdFromReservation(
      reservationId,
      renterUserId,
      vendorUserId
    );
    if (inferred == null) {
      throw new Error("Conversation not found");
    }
    return inferred;
  }

  private async inferCostumeIdFromReservation(
    reservationId: number,
    renterUserId: number,
    vendorUserId: number
  ): Promise<number | null> {
    const reservation = await this.loadReservationWithItems(reservationId);
    const ids = vendorOwnedCostumeIds(
      reservation
        ? { user_id: asNumber(reservation.user_id), items: reservation.items }
        : null,
      vendorUserId
    );
    let existing: ExistingCostumeConversation[] = [];
    if (ids.length > 1) {
      existing =
        ((await Conversation.findAll({
          where: {
            renter_user_id: renterUserId,
            vendor_user_id: vendorUserId,
            costume_id: { [Op.in]: ids }
          }
        })) as ExistingCostumeConversation[] | null) ?? [];
    }
    return preferExistingOrFirstCostumeId(ids, existing);
  }

  private async requireVendorOwnedCostume(
    costumeId: number,
    vendorUserId: number,
    options: { requirePublic?: boolean } = {}
  ) {
    const costume = (await Costume.findByPk(costumeId, {
      include: [{ model: CostumeImage }]
    })) as CostumeWithImages | null;
    const tag =
      costume && costume.owner_id != null ? { owner_id: asNumber(costume.owner_id) } : null;
    if (!keepCostumeTag(tag, asNumber(vendorUserId))) {
      throw new Error("Costume not found");
    }
    if (options.requirePublic && !isPublicCostumeListing(costume)) {
      throw new Error("Costume not found");
    }
    return costume;
  }

  private async loadCostumeSummary(
    costumeId: number | null
  ): Promise<ConversationCostumeSummary | null> {
    if (!costumeId) return null;
    const costume = (await Costume.findByPk(costumeId, {
      include: [{ model: CostumeImage }]
    })) as CostumeWithImages | null;
    return this.summaryFromCostume(costume);
  }

  private summaryFromCostume(
    costume: CostumeWithImages | null | undefined
  ): ConversationCostumeSummary | null {
    if (!costume) return null;
    return toCostumeSummary(costume, costume.CostumeImages ?? []);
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
