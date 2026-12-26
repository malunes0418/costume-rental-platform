"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { addWishlist, removeWishlist } from "@/lib/account";
import { HeartIcon } from "@radix-ui/react-icons";
import { toast } from "sonner";
import { Sparkle } from "@/components/brand/Sparkle";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  costumeId: number;
  ownerId?: number | null;
  initialSaved?: boolean;
  /** Size variant; defaults to "md" */
  size?: "sm" | "md";
  variant?: "heart" | "sparkle" | "text";
  className?: string;
  onSavedChange?: (saved: boolean) => void;
}

export function WishlistButton({
  costumeId,
  ownerId,
  initialSaved = false,
  size = "md",
  variant = "heart",
  className,
  onSavedChange,
}: WishlistButtonProps) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const isOwnCostume = !!user && ownerId === user.id;

  if (user?.role === "ADMIN") return null;
  if (isOwnCostume) return null;

  async function toggle(e: React.MouseEvent) {
    // Prevent the parent link from navigating.
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.message("Save to wishlist", {
        description: "Log in to save costumes to your wishlist.",
        action: { label: "Log in", onClick: () => window.location.assign("/login") },
      });
      return;
    }

    if (isOwnCostume) {
      toast.error("You cannot save your own listing to your wishlist.");
      return;
    }

    if (loading) return;
    setLoading(true);

    // Optimistic update.
    const wasSaved = saved;
    setSaved(!wasSaved);

    try {
      if (wasSaved) {
        await removeWishlist(costumeId);
        onSavedChange?.(false);
        toast.success("Removed from wishlist.");
      } else {
        await addWishlist(costumeId);
        onSavedChange?.(true);
        toast.success("Saved to wishlist.");
      }
    } catch {
      // Revert on failure.
      setSaved(wasSaved);
      toast.error("Could not update wishlist. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const isSmall = size === "sm";
  const isSparkle = variant === "sparkle";
  const isText = variant === "text";

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={saved}
      onClick={toggle}
      disabled={loading}
      className={cn(
        "flex items-center justify-center",
        "transition-colors duration-200 disabled:cursor-wait",
        isText
          ? "h-auto border-0 bg-transparent p-0 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          : cn(
              "border backdrop-blur-sm",
              isSparkle
                ? cn(
                    "size-10 rounded-sm",
                    !saved &&
                      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary",
                    saved && "border-primary bg-primary text-primary-foreground"
                  )
                : cn(
                    "rounded-sm",
                    isSmall ? "size-7" : "size-9",
                    !saved && "border-border/60 bg-background/80 text-muted-foreground hover:border-primary/30 hover:text-primary",
                    saved && "border-transparent bg-primary text-primary-foreground"
                  )
            ),
        className
      )}
    >
      {isText ? (
        saved ? "Saved" : "Save"
      ) : isSparkle ? (
        <Sparkle
          size={isSmall ? "sm" : "md"}
          animated={saved}
          className={cn(loading && "animate-pulse", saved && "scale-110")}
        />
      ) : (
        <HeartIcon
          className={cn(
            "transition-transform duration-200",
            isSmall ? "size-3" : "size-4",
            loading && "animate-pulse",
            saved && "scale-110"
          )}
        />
      )}
    </button>
  );
}
