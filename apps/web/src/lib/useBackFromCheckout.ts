import { useEffect, useEffectEvent } from "react";

/** Coming back from PayMongo with the Back button can wake the page as it was left, still busy. */
export function useBackFromCheckout(onBack: () => void) {
  const wake = useEffectEvent(onBack);
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) wake();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
}
