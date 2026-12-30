"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, fieldClass } from "@/components/ui/input";
import type { CostumeBrowseMeta } from "@/lib/costumes";
import { sortOptions } from "@/lib/categories";
import { cn } from "@/lib/utils";

export type ExtraFilters = { gender: string; theme: string; priceMin: string; priceMax: string; sort: string };

type MoreFiltersProps = {
  value: ExtraFilters;
  meta: CostumeBrowseMeta;
  onApply: (value: ExtraFilters) => void;
};

/** The see-through border moves the browser's arrow in from the edge. */
const selectClass = cn(fieldClass, "min-h-14 border-r-[14px] border-transparent pl-[18px]");

export function countFilters(value: ExtraFilters) {
  return [value.gender, value.theme, value.priceMin || value.priceMax, value.sort].filter(Boolean).length;
}

export function MoreFilters({ value, meta, onApply }: MoreFiltersProps) {
  const [open, setOpen] = useState(false);
  const count = countFilters(value);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    onApply({
      gender: read("gender"),
      theme: read("theme"),
      priceMin: read("priceMin"),
      priceMax: read("priceMax"),
      sort: read("sort")
    });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="text-link min-h-11 border-0 bg-transparent p-0">
        {count ? `More filters, ${count} on` : "More filters"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>More filters</DialogTitle>
          <DialogDescription className="sr-only">Narrow the costumes shown.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Show" htmlFor="filter-sort">
            <select id="filter-sort" name="sort" defaultValue={value.sort} className={selectClass}>
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value === "_newest" ? "" : option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="From" htmlFor="filter-theme">
            <select id="filter-theme" name="theme" defaultValue={value.theme} className={selectClass}>
              <option value="">Any show, game or story</option>
              {meta.themes.map((theme) => (
                <option key={theme}>{theme}</option>
              ))}
            </select>
          </Field>
          <Field label="Cut for" htmlFor="filter-gender">
            <select id="filter-gender" name="gender" defaultValue={value.gender} className={selectClass}>
              <option value="">Anyone</option>
              {meta.genders.map((gender) => (
                <option key={gender}>{gender}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Lowest price" htmlFor="filter-min">
              <Input
                id="filter-min"
                name="priceMin"
                type="number"
                min={0}
                inputMode="numeric"
                defaultValue={value.priceMin}
                placeholder={`₱${meta.priceMin}`}
              />
            </Field>
            <Field label="Highest price" htmlFor="filter-max">
              <Input
                id="filter-max"
                name="priceMax"
                type="number"
                min={0}
                inputMode="numeric"
                defaultValue={value.priceMax}
                placeholder={`₱${meta.priceMax}`}
              />
            </Field>
          </div>
          <div className="mt-1 flex flex-wrap gap-3">
            <Button type="submit" className="flex-1">
              Show costumes
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                onApply({ gender: "", theme: "", priceMin: "", priceMax: "", sort: "" });
                setOpen(false);
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
