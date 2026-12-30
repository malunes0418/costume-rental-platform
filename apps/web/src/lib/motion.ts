import type { FocusEvent } from "react";

/** True when someone has asked their device for less movement. */
export function prefersStill() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const SCROLL_LIMIT_MS = 900;

/** Scrolls smoothly to a spot and resolves once it is there, or straight away for "reduce motion". */
export function glideTo(top: number) {
  const still = prefersStill();
  const there = Math.abs(window.scrollY - top) < 2;
  window.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  if (still || there) return Promise.resolve();
  return new Promise<void>((done) => {
    const timer = window.setTimeout(finish, SCROLL_LIMIT_MS);
    function finish() {
      window.clearTimeout(timer);
      document.removeEventListener("scrollend", finish);
      done();
    }
    document.addEventListener("scrollend", finish);
  });
}

/** Browsers leave a half hidden link where it is when you tab to it, so a strip that scrolls brings it all the way in. */
export function keepInStrip(event: FocusEvent<HTMLElement>) {
  // Not for a press: moving the strip under a finger would lose the tap.
  if (event.target.matches(":focus-visible")) event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
}
