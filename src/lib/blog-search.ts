export const BLOG_SEARCH_DEBOUNCE_MS = 400;

export function buildBlogSearchHref(locale: string, tag?: string, q?: string): string {
  const params = new URLSearchParams();
  const normalizedTag = tag?.trim();
  const normalizedQuery = q?.trim();
  if (normalizedTag) {
    params.set("tag", normalizedTag);
  }
  if (normalizedQuery) {
    params.set("q", normalizedQuery);
  }
  const search = params.toString();
  return search ? `/${locale}/blog?${search}` : `/${locale}/blog`;
}

export function buildCurrentBlogHref(
  pathname: string,
  searchParams?: { get(name: string): string | null } | null,
): string {
  const params = new URLSearchParams();
  const tag = searchParams?.get("tag")?.trim();
  const q = searchParams?.get("q")?.trim();
  if (tag) {
    params.set("tag", tag);
  }
  if (q) {
    params.set("q", q);
  }
  const search = params.toString();
  return search ? `${pathname}?${search}` : pathname;
}

export function shouldNavigateBlogSearch(
  targetHref: string,
  pathname: string,
  searchParams?: { get(name: string): string | null } | null,
): boolean {
  return targetHref !== buildCurrentBlogHref(pathname, searchParams);
}

type TimerHandle = ReturnType<typeof setTimeout> | number;

export type DebouncedSearchScheduler = {
  schedule: (query: string) => void;
  flush: (query: string) => void;
  cancel: () => void;
};

export function createDebouncedSearchScheduler(options: {
  delayMs?: number;
  onSearch: (query: string) => void;
  setTimeoutFn?: (callback: () => void, delayMs: number) => TimerHandle;
  clearTimeoutFn?: (handle: TimerHandle) => void;
}): DebouncedSearchScheduler {
  const delayMs = options.delayMs ?? BLOG_SEARCH_DEBOUNCE_MS;
  const setTimeoutImpl: (callback: () => void, delayMs: number) => TimerHandle =
    options.setTimeoutFn ?? ((callback, ms) => globalThis.setTimeout(callback, ms));
  const clearTimeoutImpl: (handle: TimerHandle) => void =
    options.clearTimeoutFn ?? ((handle) => globalThis.clearTimeout(handle));
  let timer: TimerHandle | undefined;

  function cancel() {
    if (timer !== undefined) {
      clearTimeoutImpl(timer);
      timer = undefined;
    }
  }

  function schedule(query: string) {
    cancel();
    timer = setTimeoutImpl(() => {
      timer = undefined;
      options.onSearch(query);
    }, delayMs);
  }

  function flush(query: string) {
    cancel();
    options.onSearch(query);
  }

  return { schedule, flush, cancel };
}
