import { SnapHand, Sparkle } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import type { CostumeImage } from "@/lib/costumes";

/** The costume as a print, with the hand snapping beside it. */
export function HeldPhoto({ photo, handClassName }: { photo?: CostumeImage | null; handClassName?: string }) {
  return (
    <div aria-hidden="true" className="relative h-[232px] w-[270px] shrink-0 lg:h-[372px] lg:w-[434px]">
      <div className="absolute left-3 top-2 w-[166px] -rotate-3 rounded-[14px] bg-white p-1.5 lg:left-5 lg:w-[266px] lg:p-2.5">
        <CostumePhoto photo={photo} alt="" eager className="rounded-md" />
      </div>
      <Sparkle className="absolute left-[182px] top-0 size-10 text-gold lg:left-[292px] lg:size-16" />
      <span className={handClassName}>
        <SnapHand className="absolute left-[153px] top-[39px] h-[214px] lg:left-[246px] lg:top-[62px] lg:h-[343px]" />
      </span>
    </div>
  );
}
