import http from "http";
import { app } from "./app";
import { env } from "./config/env";
import { runMigrations } from "./helpers/runMigrations";
import { db } from "./models";
import { attachConversationSocket } from "./realtime/conversationSocket";
import { conversationService } from "./services/conversationServiceSingleton";

async function bootstrap() {
  await db.sequelize.authenticate();
  await runMigrations();
  const server = http.createServer(app);
  attachConversationSocket(server, conversationService);
  server.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
}

bootstrap().catch(console.error);
