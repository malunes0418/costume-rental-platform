import { Op } from "sequelize";
import {
  toCostumeSummary,
  type ConversationCostumeSummary,
  type CostumeForSummary,
  type CostumeImageForSummary
} from "../domain/conversationRules";
import { Conversation } from "../models/Conversation";
import { Costume } from "../models/Costume";
import { CostumeImage } from "../models/CostumeImage";
import { User } from "../models/User";
import { VendorProfile } from "../models/VendorProfile";
import { presenceService } from "../realtime/presenceServiceSingleton";

const PUBLIC_VENDOR_COSTUME_LIMIT = 24;

type CostumeWithImages = CostumeForSummary & {
  CostumeImages?: CostumeImageForSummary[];
};

export type VendorPublicProfile = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  business_name: string | null;
  bio: string | null;
  last_active_at: Date | string | null;
  is_online: boolean;
  profile_url: string;
  costumes: ConversationCostumeSummary[];
};

export type RenterPublicProfile = {
  id: number;
  name: string | null;
  avatar_url: string | null;
  last_active_at: Date | string | null;
  is_online: boolean;
  profile_url: string;
  placeholder: true;
};

export async function isConversationCounterpart(viewerId: number, targetId: number): Promise<boolean> {
  const viewer = Number(viewerId);
  const target = Number(targetId);
  if (!Number.isFinite(viewer) || !Number.isFinite(target) || viewer === target) {
    return false;
  }
  const row = await Conversation.findOne({
    where: {
      [Op.or]: [
        { renter_user_id: viewer, vendor_user_id: target },
        { renter_user_id: target, vendor_user_id: viewer }
      ]
    }
  });
  return Boolean(row);
}

export class PublicProfileService {
  constructor(private readonly presence: { isOnline(userId: number): boolean } = presenceService) {}

  async getVendor(userId: number): Promise<VendorPublicProfile> {
    const id = Number(userId);
    const user = await User.findByPk(id, {
      attributes: ["id", "name", "avatar_url", "last_active_at", "vendor_status"]
    });
    if (!user || user.vendor_status !== "APPROVED") {
      throw new Error("Vendor not found");
    }

    const profile = await VendorProfile.findOne({
      where: { user_id: Number(user.id) },
      attributes: ["business_name", "bio"]
    });

    const costumes = (await Costume.findAll({
      where: { owner_id: Number(user.id), status: "ACTIVE", is_active: true },
      include: [
        {
          model: CostumeImage,
          required: false,
          where: { is_primary: true },
          attributes: ["image_url", "is_primary"]
        }
      ],
      order: [["updated_at", "DESC"]],
      limit: PUBLIC_VENDOR_COSTUME_LIMIT
    })) as CostumeWithImages[];

    const summaries: ConversationCostumeSummary[] = [];
    for (const costume of costumes) {
      const summary = toCostumeSummary(costume, costume.CostumeImages ?? []);
      if (summary) summaries.push(summary);
    }

    return {
      id: Number(user.id),
      name: user.name ?? null,
      avatar_url: user.avatar_url ?? null,
      business_name: profile?.business_name ?? null,
      bio: profile?.bio ?? null,
      last_active_at: user.last_active_at ?? null,
      is_online: this.presence.isOnline(Number(user.id)),
      profile_url: `/vendors/${Number(user.id)}`,
      costumes: summaries
    };
  }

  async getRenter(viewerId: number, targetId: number): Promise<RenterPublicProfile> {
    const viewer = Number(viewerId);
    const target = Number(targetId);
    const isSelf = Number.isFinite(viewer) && Number.isFinite(target) && viewer === target;

    if (!isSelf) {
      const counterpart = await isConversationCounterpart(viewer, target);
      if (!counterpart) {
        throw new Error("Profile not found");
      }
    }

    const user = await User.findByPk(target, {
      attributes: ["id", "name", "avatar_url", "last_active_at"]
    });
    if (!user) {
      throw new Error("Profile not found");
    }

    return {
      id: Number(user.id),
      name: user.name ?? null,
      avatar_url: user.avatar_url ?? null,
      last_active_at: user.last_active_at ?? null,
      is_online: this.presence.isOnline(Number(user.id)),
      profile_url: `/users/${Number(user.id)}`,
      placeholder: true
    };
  }
}
