"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { MoonIcon as Moon, SunIcon as Sun } from "@radix-ui/react-icons";

import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [snapping, setSnapping] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  function toggle() {
    setSnapping(true);
    setTheme(isDark ? "light" : "dark");
    window.setTimeout(() => setSnapping(false), 350);
  }

  if (!mounted) {
    return <div aria-hidden="true" className="size-9" />;
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        snapping && "opacity-70"
      )}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
