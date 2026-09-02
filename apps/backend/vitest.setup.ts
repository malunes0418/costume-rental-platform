/**
 * Unit tests must run without apps/backend/.env (CI checkout has none).
 * Load .env when present, then fill any remaining keys that env.ts requires.
 */
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, ".env") });

const defaults: Record<string, string> = {
  PORT: "4000",
  DB_HOST: "127.0.0.1",
  DB_PORT: "3306",
  DB_USER: "root",
  DB_NAME: "costume_rental_test",
  JWT_SECRET: "vitest-jwt-secret-must-be-at-least-32ch",
  OAUTH_GOOGLE_CLIENT_ID: "vitest",
  OAUTH_GOOGLE_CLIENT_SECRET: "vitest",
  OAUTH_GOOGLE_CALLBACK_URL: "http://localhost:4000/api/auth/google/callback",
  EMAIL_HOST: "smtp.example.com",
  EMAIL_PORT: "587",
  EMAIL_USER: "vitest@example.com",
  EMAIL_PASSWORD: "vitest",
  FRONTEND_BASE_URL: "http://localhost:3000",
  FILE_UPLOAD_DIR: "uploads"
};

for (const [key, value] of Object.entries(defaults)) {
  if (!process.env[key]) {
    process.env[key] = value;
  }
}
