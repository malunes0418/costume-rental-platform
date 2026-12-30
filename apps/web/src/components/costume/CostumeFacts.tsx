"use client";

import { MinusIcon, PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { Sparkle } from "@/components/snap/art";
import type { Costume } from "@/lib/costumes";
import { cn } from "@/lib/utils";

const HEIGHTS = { min: 80, max: 220, start: 165 };

function heightRange(min?: number | null, max?: number | null) {
  if (min && max) return `${min} to ${max} cm`;
  if (min) return `${min} cm and taller`;
  if (max) return `Up to ${max} cm`;
  return null;
}

function fitAnswer(cm: number, min?: number | null, max?: number | null) {
  if (min && cm < min) return { good: false, text: min - cm <= 5 ? "Might run a little long on you" : "Too long for you" };
  if (max && cm > max) return { good: false, text: cm - max <= 5 ? "Might run a little short on you" : "Too short for you" };
  return { good: true, text: "Should fit your height" };
}

function HeightCheck({ min, max }: { min?: number | null; max?: number | null }) {
  const [cm, setCm] = useState(HEIGHTS.start);
  const fit = fitAnswer(cm, min, max);
  const step = (by: number) => setCm((now) => Math.min(HEIGHTS.max, Math.max(HEIGHTS.min, now + by)));
  const button =
    "grid size-11 shrink-0 place-items-center rounded-full border-0 bg-ink p-0 text-white hover:bg-ink-soft";

  return (
    <div className="mb-2 rounded-2xl bg-cream px-[18px] py-4">
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <span className="mr-auto whitespace-nowrap font-semibold">I&apos;m this tall</span>
        <span className="flex items-center gap-2 sm:gap-2.5">
          <button type="button" aria-label="Shorter" onClick={() => step(-1)} className={button}>
            <MinusIcon aria-hidden="true" className="size-5" />
          </button>
          <strong className="font-display min-w-[78px] text-center text-[22px] font-normal">{cm} cm</strong>
          <button type="button" aria-label="Taller" onClick={() => step(1)} className={button}>
            <PlusIcon aria-hidden="true" className="size-5" />
          </button>
        </span>
      </div>
      <p aria-live="polite" className="m-0 flex items-center gap-2 pt-2.5 font-bold">
        <Sparkle className={cn("size-5", fit.good ? "text-coral" : "invisible")} />
        {fit.text}
      </p>
    </div>
  );
}

/** Only what the shop filled in. Blank details are left out, never guessed. */
export function CostumeFit({ costume }: { costume: Costume }) {
  const height = heightRange(costume.height_min_cm, costume.height_max_cm);
  const rows = [
    ["Size", costume.size],
    ["Cut for", costume.gender],
    ["Height", height],
    ["Chest", costume.chest_max_cm ? `Up to ${costume.chest_max_cm} cm` : null],
    ["Waist", costume.waist_max_cm ? `Up to ${costume.waist_max_cm} cm` : null],
    ["Runs hot", costume.runs_hot === null || costume.runs_hot === undefined ? null : Number(costume.runs_hot) ? "Yes, pack a fan" : "No"],
    ["From", costume.theme]
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <section>
      <h2 className="m-0 mb-3 text-[27px]">Will it fit you?</h2>
      {height ? <HeightCheck min={costume.height_min_cm} max={costume.height_max_cm} /> : null}
      <dl className="m-0">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-line py-2.5">
            <dt>{label}</dt>
            <dd className="m-0 text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** What comes in the box, its condition and what the shop says. Nothing at all if the shop left it blank. */
export function CostumeAbout({ costume }: { costume: Costume }) {
  if (!costume.box_contents?.length && !costume.condition_note && !costume.description) return null;

  return (
    <section className="@container">
      <div className="grid grid-cols-1 gap-x-10 gap-y-7 @lg:grid-cols-2">
        {costume.box_contents?.length ? (
          <div>
            <h2 className="m-0 mb-3 text-[27px]">What&apos;s in the box</h2>
            <ul className="m-0 grid list-none gap-2 p-0">
              {costume.box_contents.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Sparkle className="size-4 shrink-0 text-coral" />
                  <span className="min-w-0">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {costume.condition_note ? (
          <div>
            <h2 className="m-0 mb-2 text-[27px]">Honest condition</h2>
            <p className="m-0 max-w-[34em] whitespace-pre-line">{costume.condition_note}</p>
          </div>
        ) : null}
        {costume.description ? (
          <div>
            <h2 className="m-0 mb-2 text-[27px]">From the shop</h2>
            <p className="m-0 max-w-[34em] whitespace-pre-line">{costume.description}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
