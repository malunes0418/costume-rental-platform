import type { Request } from "express";
import { env } from "../config/env";
import { mailer } from "../config/mailer";
import { Notification } from "../models/Notification";
import { User } from "../models/User";
import { UserNotificationPreferences } from "../models/UserNotificationPreferences";

export function shouldAttemptNotificationEmail(host: string) {
  return !/(^|\.)example\.com$/i.test(host);
}

async function sendNotificationEmail(to: string, subject: string, text: string) {
  if (!shouldAttemptNotificationEmail(env.emailHost)) {
    return;
  }
  try {
    await mailer.sendMail({ to, subject, text });
  } catch (error) {
    console.error("Failed to send notification email", error);
  }
}

/** Which of the person's email choices covers a notification. */
export function emailPreferenceFor(type: string) {
  return /PAYMENT|REFUND|SURCHARGE/.test(type) ? "payments_email" : "reservations_email";
}

async function wantsEmail(userId: number, type: string) {
  const preferences = await UserNotificationPreferences.findOne({ where: { user_id: userId } });
  return preferences?.[emailPreferenceFor(type)] ?? true;
}

export class NotificationService {
  async create(userId: number, type: string, title: string, message: string) {
    const notification = await Notification.create({
      user_id: userId,
      type,
      title,
      message
    });
    const user = await User.findByPk(userId);
    if (user?.email && (await wantsEmail(userId, type))) {
      await sendNotificationEmail(user.email, title, message);
    }
    return notification;
  }

  async createForAdmin(type: string, title: string, message: string) {
    const admins = await User.findAll({ where: { role: "ADMIN" } });
    const notifications = [];
    for (const admin of admins) {
      const n = await Notification.create({
        user_id: admin.id,
        type,
        title,
        message
      });
      notifications.push(n);
      if (admin.email) {
        await sendNotificationEmail(admin.email, title, message);
      }
    }
    return notifications;
  }

  async listUserNotifications(userId: number) {
    return Notification.findAll({ where: { user_id: userId }, order: [["created_at", "DESC"]] });
  }

  async markAsRead(userId: number, params: Request["params"]) {
    const notification = await Notification.findOne({ where: { id: Number(params.id), user_id: userId } });
    if (!notification) {
      throw new Error("Notification not found");
    }
    notification.is_read = true;
    await notification.save();
    return notification;
  }

  async markAllAsRead(userId: number) {
    await Notification.update({ is_read: true }, { where: { user_id: userId, is_read: false } });
    return { success: true };
  }
}
