import type { MouseEvent } from "react";

import { prefersStill } from "./motion";

/**
 * The way in and out of the full-screen snap page. The page opens through a spark that grows
 * from the hand you tapped, and closes back into it. Browsers without view transitions, and
 * clicks that open a new tab, just follow the link.
 */
const HAND = "snap-hand";
/** Marks the hand inside a link that opens the snap page. */
export const doorHand = { "data-door-hand": "" };
/** If the next page is this slow, stop holding the old one on screen. */
const ARRIVE_LIMIT_MS = 1500;

let arrived: (() => void) | null = null;

function openFrom(hand: Element | null | undefined) {
  const box = hand?.getBoundingClientRect();
  const seen = box && box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
  const root = document.documentElement.style;
  root.setProperty("--spark-x", seen ? `${box.left + box.width / 2}px` : "50vw");
  root.setProperty("--spark-y", seen ? `${box.top + box.height / 2}px` : "100vh");
  return seen && hand instanceof SVGElement ? hand : null;
}

/** Call from a layout effect on both pages, so the transition knows the new one is ready. */
export function arrive() {
  arrived?.();
  arrived = null;
}

export function throughSpark(event: MouseEvent<HTMLElement>, way: "open" | "close", navigate: () => void) {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (typeof document.startViewTransition !== "function") return;
  event.preventDefault();
  if (arrived) return;

  const root = document.documentElement;
  const still = prefersStill();
  let hand: SVGElement | null = null;

  if (!still) {
    root.dataset.door = way;
    if (way === "open") {
      hand = openFrom(event.currentTarget.querySelector("[data-door-hand]"));
      hand?.style.setProperty("view-transition-name", HAND);
    }
  }

  const transition = document.startViewTransition(async () => {
    await new Promise<void>((done) => {
      arrived = done;
      window.setTimeout(done, ARRIVE_LIMIT_MS);
      navigate();
    });
    arrived = null;
    if (still || way === "open") return;
    hand = openFrom(document.querySelector("nav [data-door-hand]"));
    hand?.style.setProperty("view-transition-name", HAND);
  });

  void transition.finished
    .catch(() => undefined)
    .then(() => {
      delete root.dataset.door;
      hand?.style.removeProperty("view-transition-name");
    });
}
