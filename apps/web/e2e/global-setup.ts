import { spawnSync } from "child_process";
import path from "path";

async function globalSetup() {
  const repoRoot = path.resolve(__dirname, "../../..");
  const result = spawnSync("node", ["apps/backend/seed_scripts/reset-e2e-db.mjs"], {
    cwd: repoRoot,
    env: { ...process.env, E2E_DB_NAME: process.env.E2E_DB_NAME || "costume_rental_e2e" },
    stdio: "inherit",
    shell: true
  });
  if (result.status !== 0) {
    throw new Error("E2E database reset failed");
  }
}

export default globalSetup;
