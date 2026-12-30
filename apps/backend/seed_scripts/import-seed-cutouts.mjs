/**
 * Attach cut-outs to the seeded costumes' main photos.
 * Files are seed_scripts/cutouts/<slug>.webp, slugs from costume-catalog.mjs.
 * Called by import-seed-sql.mjs after seed.sql is loaded.
 */
import { readFileSync, readdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { COSTUME_CATALOG } from "./costume-catalog.mjs";

const CUTOUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "cutouts");

export async function importSeedCutouts(connection) {
  const nameBySlug = new Map(COSTUME_CATALOG.map((costume) => [costume.slug, costume.name]));
  let updated = 0;
  for (const file of readdirSync(CUTOUT_DIR).filter((name) => name.endsWith(".webp"))) {
    const name = nameBySlug.get(file.replace(/\.webp$/, ""));
    if (!name) throw new Error(`No catalog costume for cut-out ${file}`);
    const dataUrl = `data:image/webp;base64,${readFileSync(join(CUTOUT_DIR, file)).toString("base64")}`;
    const [result] = await connection.query(
      `UPDATE costume_images ci JOIN costumes c ON c.id = ci.costume_id
       SET ci.cutout_url = ? WHERE c.name = ? AND ci.is_primary = 1`,
      [dataUrl, name]
    );
    updated += result.affectedRows;
  }
  return updated;
}
