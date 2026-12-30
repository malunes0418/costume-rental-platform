import { useEffect, useState } from "react";

/** The value once it has stopped changing, so a search doesn't ask on every letter. */
export function useSettled<T>(value: T, delay = 250) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
