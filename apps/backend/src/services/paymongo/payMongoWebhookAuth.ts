import crypto from "crypto";

export const PAYMONGO_SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export function tokensMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signatureParts(header: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const piece of header.split(",")) {
    const separator = piece.indexOf("=");
    if (separator <= 0) continue;
    parts[piece.slice(0, separator).trim()] = piece.slice(separator + 1).trim();
  }
  return parts;
}

export function verifyPayMongoSignature(options: {
  header: string;
  rawBody: string;
  secret: string;
  mode: "test" | "live";
  nowSeconds?: number;
}): boolean {
  if (!options.header || !options.secret || options.rawBody === undefined || options.rawBody === null) return false;
  const parts = signatureParts(options.header);
  const timestamp = parts.t || "";
  const expected = options.mode === "live" ? parts.li || "" : parts.te || "";
  if (!timestamp || !expected) return false;
  const issuedAt = Number(timestamp);
  if (!Number.isFinite(issuedAt)) return false;
  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - issuedAt) > PAYMONGO_SIGNATURE_TOLERANCE_SECONDS) return false;
  const digest = crypto.createHmac("sha256", options.secret).update(`${timestamp}.${options.rawBody}`).digest("hex");
  return tokensMatch(digest, expected);
}
