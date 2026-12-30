import { toast } from "sonner";

const waiting = new Set<() => void>();

/**
 * Something was saved, but reading the page again afterwards failed. Saying "that didn't work"
 * would be wrong and invites a second try, so say the page is old and offer to read it again.
 */
export function sayPageIsStale(readAgain: () => void) {
  waiting.add(readAgain);
  toast.warning("That went through, but this page is out of date.", {
    id: "stale-page",
    duration: 20_000,
    onDismiss: () => waiting.clear(),
    onAutoClose: () => waiting.clear(),
    action: {
      label: "Update it",
      onClick: () => {
        const reads = [...waiting];
        waiting.clear();
        reads.forEach((read) => read());
      }
    }
  });
}
