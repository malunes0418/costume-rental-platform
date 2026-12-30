import type { Costume } from "./costumes";
import { mainPhoto, photoLook } from "./photo";

const COLUMNS = 5;
const EXTRA_PER_BIG = 3;

export type RackRow = { costume: Costume; big: boolean };

export function isBooked(costume: Costume) {
  return costume.is_free !== undefined && !Number(costume.is_free);
}

function emptySpots(tiles: number, bigs: number, wideTiles: number) {
  const used = tiles + wideTiles * 2 + bigs * EXTRA_PER_BIG;
  return (COLUMNS - (used % COLUMNS)) % COLUMNS;
}

/**
 * Lays out one batch of costumes in five columns. Only sharp portraits may take a
 * double-size spot. One leads; more join only when they leave the last row fuller.
 */
export function layRack(costumes: readonly Costume[], { wideTiles = 0, maxBig = 3 } = {}): RackRow[] {
  const sharp = costumes.filter((costume) => {
    const photo = mainPhoto(costume);
    return photo && !isBooked(costume) && photoLook(photo).big;
  });

  let bigCount = 0;
  for (let count = 1; count <= Math.min(maxBig, sharp.length); count++) {
    const enoughAround = costumes.length - count >= (count === 1 ? 5 : 4 * count);
    const fuller =
      emptySpots(costumes.length, count, wideTiles) <= emptySpots(costumes.length, bigCount, wideTiles);
    if (enoughAround && (count === 1 || fuller)) {
      bigCount = count;
    }
  }

  const bigs = new Set(sharp.slice(0, bigCount));
  const [first, ...later] = [...bigs];
  const rest = costumes.filter((costume) => !bigs.has(costume));
  const order = first ? [first, ...rest.slice(0, 6), ...later, ...rest.slice(6)] : rest;
  return order.map((costume) => ({ costume, big: bigs.has(costume) }));
}
