import { env } from "../../config/env";

export interface PayMongoEnvironmentConfig {
  baseUrl: string;
  publicKey: string;
  secretKey: string;
  mode: "test" | "live";
  webhookSecret: string;
  publicApiBaseUrl: string;
  frontendBaseUrl: string;
  enabled: boolean;
  webhookUrl: string;
}

export function payMongoMode(secretKey: string): "test" | "live" {
  return secretKey.startsWith("sk_live_") ? "live" : "test";
}

export function readPayMongoConfig(): PayMongoEnvironmentConfig {
  const secretKey = env.paymongoSecretKey;
  const publicApiBaseUrl = env.publicApiBaseUrl;
  const webhookUrl = publicApiBaseUrl ? `${publicApiBaseUrl}/api/webhooks/paymongo` : "";

  return {
    baseUrl: env.paymongoBaseUrl || "https://api.paymongo.com",
    publicKey: env.paymongoPublicKey,
    secretKey,
    mode: payMongoMode(secretKey),
    webhookSecret: env.paymongoWebhookSecret,
    publicApiBaseUrl,
    frontendBaseUrl: env.frontendBaseUrl,
    enabled: Boolean(secretKey),
    webhookUrl
  };
}
