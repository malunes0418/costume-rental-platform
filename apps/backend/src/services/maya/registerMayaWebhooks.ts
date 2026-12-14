import { MayaClient } from "./MayaClient";
import { readMayaConfig } from "./mayaConfig";

export async function registerMayaWebhooksIfConfigured() {
  const config = readMayaConfig();
  if (!config.webhookToken) {
    console.log("[Maya] MAYA_WEBHOOK_TOKEN is not set. Webhook delivery stays off until it is.");
    return;
  }

  const path = `/api/webhooks/maya/${config.webhookToken}`;
  if (!config.webhookUrl) {
    console.log(`[Maya] Webhook path: ${path}`);
    console.log(
      "[Maya] Set PUBLIC_API_BASE_URL to the public https origin of this API, then register that URL in Maya for PAYMENT_SUCCESS, PAYMENT_FAILED, PAYMENT_EXPIRED, and PAYMENT_CANCELLED."
    );
    return;
  }

  console.log(`[Maya] Webhook URL: ${config.webhookUrl}`);
  if (!config.enabled) {
    console.log("[Maya] API keys are not set. Checkout stays off until MAYA_PUBLIC_KEY and MAYA_SECRET_KEY are provided.");
    return;
  }
  if (!config.webhookUrl.startsWith("https://")) {
    console.log("[Maya] PUBLIC_API_BASE_URL must use https. Skipping automatic webhook registration.");
    return;
  }

  try {
    await new MayaClient(config).ensureWebhooks(config.webhookUrl);
    console.log("[Maya] Registered PAYMENT_SUCCESS, PAYMENT_FAILED, PAYMENT_EXPIRED, and PAYMENT_CANCELLED.");
  } catch (error) {
    console.error("[Maya] Could not register webhooks:", error instanceof Error ? error.message : error);
  }
}
