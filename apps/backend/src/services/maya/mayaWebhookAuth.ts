import crypto from "crypto";

/** Published Maya Checkout webhook source addresses. */
const SANDBOX_IPS = ["13.229.160.234", "3.1.199.75"];
const PRODUCTION_IPS = ["18.138.50.235", "3.1.207.200"];

export function mayaWebhookIps(environment: "sandbox" | "production"): string[] {
  return environment === "production" ? PRODUCTION_IPS : SANDBOX_IPS;
}

export function normalizeIp(ip: string): string {
  return ip.replace(/^::ffff:/, "").trim();
}

export function isMayaWebhookAllowed(
  ip: string,
  environment: "sandbox" | "production",
  enforce: boolean
): boolean {
  if (!enforce) return true;
  return mayaWebhookIps(environment).includes(normalizeIp(ip));
}

export function tokensMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function requestClientIp(headers: Record<string, unknown>, fallback = ""): string {
  const forwarded = headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof raw === "string" && raw.trim()) {
    return normalizeIp(raw.split(",")[0] || "");
  }
  return normalizeIp(fallback);
}
