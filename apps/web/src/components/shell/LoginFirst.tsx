import Link from "next/link";

import { SnapHand } from "@/components/snap/art";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";

export function LoginFirst({ title, next }: { title: string; next: string }) {
  return (
    <main>
      <Stage title={title} aside={<SnapHand className="-mb-8 hidden h-72 text-ink sm:block" />}>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonVariants({ variant: "ink", size: "lg" })}>
          Log in
        </Link>
        <Link
          href={`/register?next=${encodeURIComponent(next)}`}
          className={buttonVariants({ variant: "paper", size: "lg" })}
        >
          Join SnapCos
        </Link>
      </Stage>
    </main>
  );
}
