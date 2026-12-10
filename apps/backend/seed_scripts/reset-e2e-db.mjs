/**
 * Create costume_rental_e2e, run migrations, import seed.sql.
 * Honors DB_* from the environment; does not override a pre-set DB_NAME
 * except to default it to costume_rental_e2e.
 */
import { spawnSync } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

const __dirname = dirname(fileURLToPath(import.meta.url));
const backendRoot = join(__dirname, "..");
dotenv.config({ path: join(backendRoot, ".env") });

const dbName = process.env.E2E_DB_NAME || "costume_rental_e2e";
const host = process.env.DB_HOST || "127.0.0.1";
const port = Number(process.env.DB_PORT) || 3306;
const user = process.env.DB_USER || "root";
const password = process.env.DB_PASSWORD || "";

const connection = await mysql.createConnection({ host, port, user, password });
await connection.query(
  `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
);
await connection.end();

// Playwright starts webServer before globalSetup. The backend authenticate()
// needs the schema to exist; migrate+seed still run in globalSetup.
if (process.env.E2E_ENSURE_DB_ONLY === "1") {
  console.log(`E2E database ${dbName} exists.`);
  process.exit(0);
}

const env = { ...process.env, DB_NAME: dbName };

function run(command, args) {
  const result = spawnSync(command, args, { cwd: backendRoot, env, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("npx", ["sequelize-cli", "db:migrate"]);
run("node", ["seed_scripts/import-seed-sql.mjs"]);

console.log(`E2E database ${dbName} is migrated and seeded.`);
