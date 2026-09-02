import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMail, notificationCreate, userFindByPk, userFindAll } = vi.hoisted(() => ({
  sendMail: vi.fn(),
  notificationCreate: vi.fn(),
  userFindByPk: vi.fn(),
  userFindAll: vi.fn()
}));

vi.mock("../config/mailer", () => ({
  mailer: { sendMail }
}));

vi.mock("../config/env", () => ({
  env: { emailHost: "smtp.mail.test" }
}));

vi.mock("../models/Notification", () => ({
  Notification: {
    create: (...args: unknown[]) => notificationCreate(...args),
    findOne: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn()
  }
}));

vi.mock("../models/User", () => ({
  User: {
    findByPk: (...args: unknown[]) => userFindByPk(...args),
    findAll: (...args: unknown[]) => userFindAll(...args)
  }
}));

import { NotificationService, shouldAttemptNotificationEmail } from "./NotificationService";

describe("NotificationService email delivery", () => {
  const service = new NotificationService();

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    sendMail.mockReset();
    notificationCreate.mockReset();
    userFindByPk.mockReset();
    userFindAll.mockReset();
    notificationCreate.mockResolvedValue({ id: 1 });
    userFindByPk.mockResolvedValue({ email: "vendor1@example.com" });
    userFindAll.mockResolvedValue([{ id: 1, email: "admin@admin.com" }]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("skips placeholder SMTP hosts used in CI", () => {
    expect(shouldAttemptNotificationEmail("smtp.example.com")).toBe(false);
    expect(shouldAttemptNotificationEmail("smtp.mail.test")).toBe(true);
  });

  it("create still returns the in-app notification when SMTP fails", async () => {
    sendMail.mockRejectedValue(new Error("SMTP down"));
    const result = await service.create(2, "RESERVATION_CHECKED_OUT", "Checked out", "body");
    expect(notificationCreate).toHaveBeenCalled();
    expect(result).toEqual({ id: 1 });
  });

  it("createForAdmin still returns in-app notifications when SMTP fails", async () => {
    sendMail.mockRejectedValue(new Error("SMTP down"));
    const result = await service.createForAdmin("PAYMENT_PROOF_UPLOADED", "Proof", "body");
    expect(result).toHaveLength(1);
  });
});
