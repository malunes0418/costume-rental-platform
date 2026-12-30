"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Sparkle } from "@/components/snap/art";
import { useAuth } from "@/lib/auth";
import { useSaved } from "@/lib/SavedContext";
import { cn } from "@/lib/utils";

type SaveButtonProps = { costumeId: number; name: string; className?: string; labelled?: boolean };

/** The sparkle in the bitten corner of a photo. Gold means saved. */
export function SaveButton({ costumeId, name, className, labelled = false }: SaveButtonProps) {
  const { user } = useAuth();
  const { isSaved, toggleSaved } = useSaved();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const saved = isSaved(costumeId);

  if (user?.role === "ADMIN") return null;

  async function toggle() {
    if (!user) {
      toast(`Log in to save ${name}`, {
        action: {
          label: "Log in",
          onClick: () => {
            const here = `${window.location.pathname}${window.location.search}`;
            router.push(`/login?next=${encodeURIComponent(here)}`);
          }
        }
      });
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const nowSaved = await toggleSaved(costumeId);
      setJustSaved(nowSaved);
      toast(nowSaved ? "Saved to wishlist." : "Removed from wishlist.");
    } catch {
      toast.error("That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={labelled ? undefined : saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "group/save",
        labelled ? "text-link gap-2" : "grid size-11 place-items-center",
        className
      )}
    >
      <Sparkle
        outlined
        className={cn(
          "transition-transform duration-300 group-hover/save:rotate-45 group-hover/save:scale-110",
          labelled ? "size-6" : "size-[30px]",
          saved ? "text-gold" : "text-white",
          saved && justSaved && "animate-spark-pop"
        )}
      />
      {labelled ? (saved ? "Saved" : "Save it") : null}
    </button>
  );
}
