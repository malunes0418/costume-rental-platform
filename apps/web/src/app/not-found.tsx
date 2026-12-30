import type { Metadata } from "next";
import Link from "next/link";

import { SnapHand } from "@/components/snap/art";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <main>
      <Stage
        title="Nothing on this hanger"
        lead="The link may be old, or a letter went missing."
        aside={<SnapHand className="-mb-8 hidden h-72 text-ink sm:block" />}
      >
        <Link href="/" className={buttonVariants({ variant: "ink", size: "lg" })}>
          Find a costume
        </Link>
      </Stage>
    </main>
  );
}
