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

async function withDb(fn) {
  const db = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database: dbName,
    multipleStatements: true
  });
  try {
    await fn(db);
  } finally {
    await db.end();
  }
}

run("npx", ["sequelize-cli", "db:migrate"]);

// seed.sql still inserts messages without conversation_id (pre-messenger dump).
await withDb(async (db) => {
  await db.query(`
    SET FOREIGN_KEY_CHECKS = 0;
    TRUNCATE TABLE conversation_reads;
    TRUNCATE TABLE conversations;
    ALTER TABLE messages MODIFY conversation_id BIGINT UNSIGNED NULL;
    SET FOREIGN_KEY_CHECKS = 1;
  `);
});

run("node", ["seed_scripts/import-seed-sql.mjs"]);

await withDb(async (db) => {
  await db.query(`
    INSERT INTO conversations (renter_user_id, vendor_user_id, costume_id, created_at, updated_at)
    SELECT DISTINCT r.user_id, c.owner_id, c.id, NOW(), NOW()
    FROM messages m
    INNER JOIN reservations r ON r.id = m.reservation_id
    INNER JOIN reservation_items ri ON ri.reservation_id = r.id
    INNER JOIN costumes c ON c.id = ri.costume_id
    WHERE r.user_id IS NOT NULL
      AND c.owner_id IS NOT NULL
      AND r.user_id <> c.owner_id
    ON DUPLICATE KEY UPDATE updated_at = NOW();

    UPDATE messages m
    INNER JOIN reservations r ON r.id = m.reservation_id
    INNER JOIN reservation_items ri ON ri.reservation_id = r.id
    INNER JOIN costumes c ON c.id = ri.costume_id
    INNER JOIN conversations conv
      ON conv.renter_user_id = r.user_id
      AND conv.vendor_user_id = c.owner_id
      AND conv.costume_id = c.id
    SET m.conversation_id = conv.id;

    DELETE FROM messages WHERE conversation_id IS NULL;
    ALTER TABLE messages MODIFY conversation_id BIGINT UNSIGNED NOT NULL;
  `);
});

console.log(`E2E database ${dbName} is migrated and seeded.`);
