import { presenceService } from "../realtime/presenceServiceSingleton";
import { PublicProfileService } from "./PublicProfileService";

export const publicProfileService = new PublicProfileService(presenceService);
