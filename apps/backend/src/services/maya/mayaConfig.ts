import { env } from "../../config/env";

export interface MayaEnvironmentConfig {
  baseUrl: string;
  publicKey: string;
  secretKey: string;
  environment: "sandbox" | "production";
  webhookToken: string;
  enforceIp: boolean;
  publicApiBaseUrl: string;
  frontendBaseUrl: string;
  enabled: boolean;
  webhookUrl: string;
}

export function readMayaConfig(): MayaEnvironmentConfig {
  const environment = env.mayaEnvironment === "production" ? "production" : "sandbox";
  const baseUrl =
    env.mayaBaseUrl ||
    (environment === "production" ? "https://pg.maya.ph" : "https://pg-sandbox.paymaya.com");
  const webhookToken = env.mayaWebhookToken;
  const publicApiBaseUrl = env.publicApiBaseUrl;
  const webhookUrl =
    publicApiBaseUrl && webhookToken ? `${publicApiBaseUrl}/api/webhooks/maya/${webhookToken}` : "";

  return {
    baseUrl,
    publicKey: env.mayaPublicKey,
    secretKey: env.mayaSecretKey,
    environment,
    webhookToken,
    enforceIp: env.mayaWebhookEnforceIp,
    publicApiBaseUrl,
    frontendBaseUrl: env.frontendBaseUrl,
    enabled: Boolean(env.mayaPublicKey && env.mayaSecretKey),
    webhookUrl
  };
}
