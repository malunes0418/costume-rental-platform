import { presenceService } from "../realtime/presenceServiceSingleton";
import { ConversationService } from "./ConversationService";

export const conversationService = new ConversationService(presenceService);
