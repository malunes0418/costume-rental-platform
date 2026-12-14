import http from "http";
import { app } from "./app";
import { env } from "./config/env";
import { runMigrations } from "./helpers/runMigrations";
import { db } from "./models";
import { attachConversationSocket } from "./realtime/conversationSocket";
import { presenceService } from "./realtime/presenceServiceSingleton";
import { conversationService } from "./services/conversationServiceSingleton";
import { registerMayaWebhooksIfConfigured } from "./services/maya/registerMayaWebhooks";

async function bootstrap() {
  await db.sequelize.authenticate();
  await runMigrations();
  const server = http.createServer(app);
  attachConversationSocket(server, conversationService, presenceService);
  server.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
    void registerMayaWebhooksIfConfigured();
  });
}

bootstrap().catch(console.error);
