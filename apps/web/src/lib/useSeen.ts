"use client";

import { useEffect, useRef, useState } from "react";

/** Turns true once, the first time most of the element is on screen. */
export function useSeen<T extends Element>(threshold = 0.6) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { threshold }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen, threshold]);

  return { ref, seen };
}
