import { CostumeTile } from "@/components/snap/CostumeTile";
import type { Costume } from "@/lib/costumes";
import { layRack } from "@/lib/rack";

/** The uneven grid, for a list that is already complete. Sharp photos get the big spots. */
export function CostumeRack({ costumes, canSave }: { costumes: Costume[]; canSave: boolean }) {
  return (
    <div className="rack">
      {layRack(costumes, { maxBig: costumes.length > 4 ? 2 : 0 }).map(({ costume, big }, index) => (
        <CostumeTile key={costume.id} costume={costume} big={big} canSave={canSave} eager={index < 4} />
      ))}
    </div>
  );
}
