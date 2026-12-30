import { PayMongoClient } from "./PayMongoClient";
import { readPayMongoConfig } from "./payMongoConfig";

export async function registerPayMongoWebhooksIfConfigured() {
  const config = readPayMongoConfig();
  if (!config.webhookUrl) {
    console.log("[PayMongo] Webhook path: /api/webhooks/paymongo");
    console.log("[PayMongo] Set PUBLIC_API_BASE_URL to the public https origin of this API so the paid webhook can be registered.");
    return;
  }

  console.log(`[PayMongo] Webhook URL: ${config.webhookUrl}`);
  if (!config.enabled) {
    console.log("[PayMongo] PAYMONGO_SECRET_KEY is not set. Checkout stays off until it is provided.");
    return;
  }
  if (!config.webhookUrl.startsWith("https://")) {
    console.log("[PayMongo] PUBLIC_API_BASE_URL must use https. Skipping automatic webhook registration.");
    return;
  }

  try {
    const result = await new PayMongoClient(config).ensurePaidWebhook(config.webhookUrl);
    if (!result.created) {
      console.log("[PayMongo] checkout_session.payment.paid is already registered.");
      if (result.missingEvents.length) {
        console.log(
          `[PayMongo] Add ${result.missingEvents.join(" and ")} to this webhook in the PayMongo dashboard. Until then refunds are checked every 15 minutes.`
        );
      }
      if (!config.webhookSecret) {
        console.log("[PayMongo] PAYMONGO_WEBHOOK_SECRET is not set. Webhook delivery stays off until the signing secret is configured.");
      }
      return;
    }
    console.log("[PayMongo] Registered the payment and refund webhook.");
    if (result.secretKey) {
      console.log(`[PayMongo] Set PAYMONGO_WEBHOOK_SECRET to ${result.secretKey}`);
    }
    console.log("[PayMongo] Webhook delivery stays off until PAYMONGO_WEBHOOK_SECRET is set.");
  } catch (error) {
    console.error("[PayMongo] Could not register webhooks:", error instanceof Error ? error.message : error);
  }
}
