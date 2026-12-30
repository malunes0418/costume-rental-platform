import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandLogoVariant = "full" | "mark";
type BrandLogoSize = "sm" | "md" | "lg";

type BrandLogoProps = {
  className?: string;
  href?: string;
  priority?: boolean;
  size?: BrandLogoSize;
  variant?: BrandLogoVariant;
  /** "auto" follows the theme. "dark" is for surfaces that are dark in both themes. */
  tone?: "auto" | "dark";
};

const LOCKUP_IMAGE = {
  light: "/brand/snapcos-lockup-light.png",
  dark: "/brand/snapcos-lockup-dark.png",
  width: 1520,
  height: 555,
} as const;

const MARK_IMAGE = {
  light: "/brand/snapcos-mark.png",
  width: 445,
  height: 555,
} as const;

const LOCKUP_CLASSES: Record<BrandLogoSize, string> = {
  sm: "h-9",
  md: "h-10 md:h-12",
  lg: "h-16",
};

const MARK_BOX_CLASSES: Record<BrandLogoSize, string> = {
  sm: "size-7 rounded-[0.9rem] p-1",
  md: "size-8 rounded-[1rem] p-1",
  lg: "size-10 rounded-[1.15rem] p-1.5",
};

const MARK_IMAGE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "size-5",
  md: "size-6",
  lg: "size-7",
};

function BrandMark({ priority = false, size = "md" }: Pick<BrandLogoProps, "priority" | "size">) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-black/5 bg-[oklch(0.97_0.01_30)] dark:border-white/10 dark:bg-[oklch(0.92_0.01_30)]",
        MARK_BOX_CLASSES[size]
      )}
    >
      <Image
        alt="SnapCos"
        className={cn("shrink-0 object-contain", MARK_IMAGE_CLASSES[size])}
        height={MARK_IMAGE.height}
        preload={priority}
        src={MARK_IMAGE.light}
        width={MARK_IMAGE.width}
      />
    </span>
  );
}

/** The real artwork. The hidden half has display:none, so screen readers hear the name once. */
function BrandLockup({
  priority = false,
  size = "md",
  tone = "auto",
}: Pick<BrandLogoProps, "priority" | "size" | "tone">) {
  const shared = {
    alt: "SnapCos",
    height: LOCKUP_IMAGE.height,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    sizes: "180px",
    width: LOCKUP_IMAGE.width,
  };
  const imageClass = cn("w-auto max-w-none", LOCKUP_CLASSES[size]);

  if (tone === "dark") {
    return <Image {...shared} className={imageClass} src={LOCKUP_IMAGE.dark} />;
  }
  return (
    <>
      <Image {...shared} className={cn(imageClass, "dark:hidden")} src={LOCKUP_IMAGE.light} />
      <Image {...shared} className={cn(imageClass, "hidden dark:block")} src={LOCKUP_IMAGE.dark} />
    </>
  );
}

export function BrandLogo({
  className,
  href,
  priority = false,
  size = "md",
  variant = "full",
  tone = "auto",
}: BrandLogoProps) {
  const mark =
    variant === "mark" ? (
      <BrandMark priority={priority} size={size} />
    ) : (
      <BrandLockup priority={priority} size={size} tone={tone} />
    );
  if (!href) {
    return <span className={cn("inline-flex items-center", className)}>{mark}</span>;
  }
  return (
    <Link
      href={href}
      aria-label="SnapCos home"
      className={cn(
        "inline-flex items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      {mark}
    </Link>
  );
}
