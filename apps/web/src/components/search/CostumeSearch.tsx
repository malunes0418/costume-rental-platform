"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MagnifyingGlassIcon as Search } from "@radix-ui/react-icons";
import { Input } from "@/components/ui/input";
import { listCostumes, type Costume } from "@/lib/costumes";
import { SearchSuggestions } from "./SearchSuggestions";

const DEBOUNCE_MS = 300;
const SUGGEST_PAGE_SIZE = 8;

type CostumeSearchProps = {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
};

export function CostumeSearch({ variant, onNavigate }: CostumeSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);
  const debounceRef = useRef<number | null>(null);

  const isMarketplace = pathname === "/";
  const urlQuery = searchParams.get("q") || "";
  const [q, setQ] = useState(urlQuery);
  const [items, setItems] = useState<Costume[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number; width: number } | null>(
    null
  );

  useEffect(() => {
    if (inputRef.current && document.activeElement === inputRef.current) return;
    setQ(urlQuery);
  }, [urlQuery]);

  const updateMenuBox = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMenuBox({ top: rect.bottom + 6, left: rect.left, width: rect.width });
  }, []);

  const applyMarketplaceQuery = useCallback(
    (value: string, replace: boolean) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = value.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      params.delete("page");
      const href = params.toString() ? `/?${params.toString()}` : "/";
      if (replace) router.replace(href);
      else router.push(href);
    },
    [router, searchParams]
  );

  const goMarketplace = useCallback(
    (value: string) => {
      if (isMarketplace) {
        applyMarketplaceQuery(value, false);
      } else {
        const trimmed = value.trim();
        router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
      }
      onNavigate?.();
    },
    [applyMarketplaceQuery, isMarketplace, onNavigate, router]
  );

  const fetchSuggestions = useCallback(
    async (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) {
        setItems([]);
        setError(null);
        setIsLoading(false);
        setOpen(false);
        return;
      }
      const id = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);
      setOpen(true);
      updateMenuBox();
      try {
        const result = await listCostumes({ q: trimmed, pageSize: SUGGEST_PAGE_SIZE });
        if (id !== requestIdRef.current) return;
        setItems(result.data);
        setActiveIndex(-1);
      } catch {
        if (id !== requestIdRef.current) return;
        setItems([]);
        setError("Couldn’t load matches");
      } finally {
        if (id === requestIdRef.current) setIsLoading(false);
      }
    },
    [updateMenuBox]
  );

  useEffect(() => {
    if (isMarketplace && q.trim() === urlQuery.trim()) return;
    if (!isMarketplace && !q.trim()) {
      setOpen(false);
      setItems([]);
      setError(null);
      return;
    }

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      if (isMarketplace) {
        applyMarketplaceQuery(q, true);
        return;
      }
      void fetchSuggestions(q);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [q, isMarketplace, urlQuery, applyMarketplaceQuery, fetchSuggestions]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!isMarketplace && activeIndex >= 0 && items[activeIndex]) {
      requestIdRef.current += 1;
      router.push(`/costumes/${items[activeIndex].id}`);
      setOpen(false);
      onNavigate?.();
      return;
    }
    goMarketplace(q);
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (isMarketplace || !open || items.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current < items.length - 1 ? current + 1 : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? items.length - 1 : current - 1));
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        variant === "desktop"
          ? "hidden w-full max-w-[15rem] sm:block lg:max-w-[17rem]"
          : "flex w-full"
      }
    >
      <div ref={wrapRef} className="shop-search relative w-full">
        <Search className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setActiveIndex(-1);
            if (!event.target.value.trim()) {
              setOpen(false);
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (!isMarketplace && q.trim()) {
              setOpen(true);
              updateMenuBox();
            }
          }}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 150);
          }}
          placeholder="Search costumes"
          aria-label="Search costumes"
          role={isMarketplace ? "searchbox" : "combobox"}
          aria-expanded={isMarketplace ? undefined : open}
          aria-controls={isMarketplace ? undefined : listboxId}
          aria-autocomplete={isMarketplace ? undefined : "list"}
          autoComplete="off"
          className="h-10 rounded-full border-transparent bg-[oklch(0.96_0.006_155)] pl-4 pr-9 shadow-none"
        />
      </div>
      {!isMarketplace ? (
        <SearchSuggestions
          open={open}
          query={q.trim()}
          items={items}
          isLoading={isLoading}
          error={error}
          activeIndex={activeIndex}
          listboxId={listboxId}
          menuBox={menuBox}
          onHighlight={setActiveIndex}
          onSelect={(costume) => {
            router.push(`/costumes/${costume.id}`);
            setOpen(false);
            onNavigate?.();
          }}
        />
      ) : null}
    </form>
  );
}
