import type { ContentLocale } from "./schemas.ts";

export const BLOG_PAGE_SIZE = 8;

export type PaginatedResult<T> = {
  items: readonly T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number = BLOG_PAGE_SIZE,
): PaginatedResult<T> {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError(`Page must be a positive integer, received ${page}`);
  }
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError(`Page size must be a positive integer, received ${pageSize}`);
  }

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
  };
}

export type BlogPageQuery = {
  tag?: string;
  q?: string;
};

export function getBlogPageHref(
  locale: ContentLocale,
  page: number,
  query?: BlogPageQuery,
): string {
  if (!Number.isInteger(page) || page < 1) {
    throw new RangeError(`Page must be a positive integer, received ${page}`);
  }
  const basePath = page === 1 ? `/${locale}/blog` : `/${locale}/blog/page/${page}`;
  if (!query) {
    return basePath;
  }
  const params = new URLSearchParams();
  const normalizedTag = query.tag?.trim();
  const normalizedQuery = query.q?.trim();
  if (normalizedTag) {
    params.set("tag", normalizedTag);
  }
  if (normalizedQuery) {
    params.set("q", normalizedQuery);
  }
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}
