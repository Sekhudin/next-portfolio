"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from "react";

import {
  BLOG_SEARCH_DEBOUNCE_MS,
  buildBlogSearchHref,
  createDebouncedSearchScheduler,
  shouldNavigateBlogSearch,
} from "@/lib/blog-search";

type BlogSearchInputProps = {
  locale: string;
  initialQuery?: string;
  activeTag?: string;
  label: string;
  placeholder: string;
  clearLabel: string;
};

export function BlogSearchInput({
  locale,
  initialQuery = "",
  activeTag,
  label,
  placeholder,
  clearLabel,
}: BlogSearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const navigateRef = useRef<(nextQuery: string, mode: "push" | "replace") => void>(() => {});
  const schedulerRef = useRef(
    createDebouncedSearchScheduler({
      delayMs: BLOG_SEARCH_DEBOUNCE_MS,
      onSearch: (query) => navigateRef.current(query, "replace"),
    }),
  );

  const navigateWithQuery = useCallback(
    (nextQuery: string, mode: "push" | "replace") => {
      const targetHref = buildBlogSearchHref(locale, activeTag, nextQuery);
      if (!shouldNavigateBlogSearch(targetHref, pathname, searchParams)) {
        return;
      }
      if (mode === "push") {
        router.push(targetHref);
      } else {
        router.replace(targetHref, { scroll: false });
      }
    },
    [activeTag, locale, pathname, router, searchParams],
  );

  useEffect(() => {
    navigateRef.current = navigateWithQuery;
  }, [navigateWithQuery]);

  useEffect(() => {
    schedulerRef.current.cancel();
    setValue(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const scheduler = schedulerRef.current;
    return () => {
      scheduler.cancel();
    };
  }, []);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    setValue(nextValue);
    schedulerRef.current.schedule(nextValue);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    schedulerRef.current.cancel();
    navigateWithQuery(value, "push");
  }

  function handleClear() {
    schedulerRef.current.cancel();
    setValue("");
    navigateWithQuery("", "push");
  }

  return (
    <search className="w-full max-w-sm">
      <form className="relative w-full" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="blog-title-search">
          {label}
        </label>
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          autoComplete="off"
          className="h-10 w-full rounded-lg border border-border bg-card pr-9 pl-10 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-fast focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          id="blog-title-search"
          name="q"
          onChange={handleChange}
          placeholder={placeholder}
          type="search"
          value={value}
        />
        {value.trim().length > 0 ? (
          <button
            aria-label={clearLabel}
            className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={handleClear}
            type="button"
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </button>
        ) : null}
      </form>
    </search>
  );
}
