/**
 * Fills in width and height for photos saved before sizes were stored.
 *
 *   npm run images:backfill                 records sizes only
 *   npm run images:backfill -- --to-files   also moves photos stored inside the database into files
 */
import { literal } from "sequelize";
import { sequelize } from "../config/db";
import { CostumeImage } from "../models/CostumeImage";
import { CostumeImageService } from "../services/CostumeImageService";

async function main() {
  const toFiles = process.argv.includes("--to-files");
  const service = new CostumeImageService();
  const embedded = literal("image_url LIKE 'data:image/%'");
  const rows = await CostumeImage.findAll({
    attributes: ["id", "width", [embedded, "embedded"]],
    order: [["id", "ASC"]]
  });

  const counts = { sized: 0, moved: 0, unreadable: 0 };
  for (const { id, width, ...rest } of rows.map((row) => row.toJSON() as { id: number; width: number | null; embedded?: number })) {
    const move = toFiles && Boolean(rest.embedded);
    if (width && !move) continue;
    const image = await CostumeImage.findByPk(id);
    if (!image) continue;

    if (move) {
      const source = Buffer.from(image.image_url.slice(image.image_url.indexOf(",") + 1), "base64");
      const stored = await service.store(source).catch(() => null);
      if (stored) {
        await image.update(stored);
        counts.moved += 1;
        continue;
      }
    }
    const size = await service.measure(image.image_url);
    if (size) {
      await image.update(size);
      counts.sized += 1;
    } else {
      counts.unreadable += 1;
    }
  }
  console.log(`Costume photos: ${counts.sized} sized, ${counts.moved} moved to files, ${counts.unreadable} unreadable.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
