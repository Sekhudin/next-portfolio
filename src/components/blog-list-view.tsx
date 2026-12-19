import { ArrowLeftIcon, ArrowRightIcon, PenLineIcon, SearchXIcon } from "lucide-react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

import { BlogSearchInput } from "@/components/blog-search-input";
import { PageHeader } from "@/components/page-header";
import { Link } from "@/i18n/navigation";
import {
  type BlogPostSummary,
  type ContentLocale,
  getBlogPageHref,
  type PaginatedResult,
} from "@/lib/content";
import { formatIsoDate } from "@/lib/format-date";

type BlogListViewProps = {
  locale: ContentLocale;
  pagination: PaginatedResult<BlogPostSummary>;
  tags: readonly string[];
  hasAnyPosts: boolean;
  activeTag?: string;
  searchQuery?: string;
};

export async function BlogListView({
  locale,
  pagination,
  tags,
  hasAnyPosts,
  activeTag,
  searchQuery,
}: BlogListViewProps) {
  const t = await getTranslations({ locale, namespace: "BlogPage" });
  const normalizedActiveTag = activeTag?.trim() || undefined;
  const normalizedSearchQuery = searchQuery?.trim() || undefined;
  const hasActiveFilter = Boolean(normalizedActiveTag || normalizedSearchQuery);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      {!hasAnyPosts ? (
        <section
          aria-labelledby="blog-empty-heading"
          className="mt-12 border-t border-border pt-14 pb-8"
        >
          <div className="mx-auto max-w-md space-y-4 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-control">
              <PenLineIcon aria-hidden="true" className="size-5" />
            </span>
            <h2
              className="text-xl font-semibold tracking-tight text-foreground"
              id="blog-empty-heading"
            >
              {t("emptyTitle")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("emptyDescription")}
            </p>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-labelledby="blog-topics-heading"
            className="mt-10 space-y-4 border-t border-border pt-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <BlogSearchInput
                activeTag={normalizedActiveTag}
                clearLabel={t("searchClearLabel")}
                initialQuery={normalizedSearchQuery ?? ""}
                label={t("searchLabel")}
                locale={locale}
                placeholder={t("searchPlaceholder")}
              />

              {hasActiveFilter ? (
                <NextLink
                  className="inline-flex w-fit items-center rounded-sm text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href={getBlogPageHref(locale, 1)}
                >
                  {t("clearFiltersLabel")}
                </NextLink>
              ) : null}
            </div>

            {tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
                <h2
                  className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                  id="blog-topics-heading"
                >
                  {t("topicsLabel")}
                </h2>
                <ul className="flex flex-wrap gap-2">
                  <li>
                    <NextLink
                      aria-current={!normalizedActiveTag ? "true" : undefined}
                      className={
                        !normalizedActiveTag
                          ? "inline-flex rounded-md border border-nav-active-foreground/30 bg-nav-active px-2.5 py-1 text-xs font-medium text-nav-active-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          : "inline-flex rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors duration-fast hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      }
                      href={getBlogPageHref(locale, 1, { q: normalizedSearchQuery })}
                    >
                      {t("allTagsLabel")}
                    </NextLink>
                  </li>
                  {tags.map((tag) => {
                    const isActive = normalizedActiveTag?.toLowerCase() === tag.toLowerCase();
                    return (
                      <li key={tag}>
                        <NextLink
                          aria-current={isActive ? "true" : undefined}
                          aria-label={t("filterByTagAriaLabel", { tag })}
                          className={
                            isActive
                              ? "inline-flex rounded-md border border-nav-active-foreground/30 bg-nav-active px-2.5 py-1 text-xs font-medium text-nav-active-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              : "inline-flex rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors duration-fast hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          }
                          href={getBlogPageHref(locale, 1, {
                            tag: isActive ? undefined : tag,
                            q: normalizedSearchQuery,
                          })}
                        >
                          {tag}
                        </NextLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </section>

          {pagination.totalItems === 0 ? (
            <section
              aria-labelledby="blog-empty-filtered-heading"
              className="mt-6 border-t border-border pt-14 pb-8"
            >
              <div className="mx-auto max-w-md space-y-4 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-control">
                  <SearchXIcon aria-hidden="true" className="size-5" />
                </span>
                <h2
                  className="text-xl font-semibold tracking-tight text-foreground"
                  id="blog-empty-filtered-heading"
                >
                  {t("emptyFilteredTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t("emptyFilteredDescription")}
                </p>
                {hasActiveFilter ? (
                  <div className="pt-1">
                    <NextLink
                      className="inline-flex items-center rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      href={getBlogPageHref(locale, 1)}
                    >
                      {t("clearFiltersLabel")}
                    </NextLink>
                  </div>
                ) : null}
              </div>
            </section>
          ) : (
            <>
              <div className="mt-6 divide-y divide-border border-t border-border">
                {pagination.items.map((post) => (
                  <article
                    className="grid grid-cols-1 gap-4 py-8 md:grid-cols-[12rem_1fr] md:gap-10"
                    key={post.slug}
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:flex-col md:items-start md:gap-2">
                      <time
                        className="text-sm font-medium text-muted-foreground"
                        dateTime={post.publishedAt}
                      >
                        {formatIsoDate(post.publishedAt, locale)}
                      </time>
                      {post.featured ? (
                        <span className="rounded-full bg-nav-active px-3 py-1 text-xs font-medium text-nav-active-foreground">
                          {t("featuredLabel")}
                        </span>
                      ) : null}
                    </div>

                    <div className="max-w-2xl space-y-3.5">
                      <h2 className="text-xl font-semibold tracking-tight text-foreground">
                        <Link
                          className="rounded-sm transition-colors duration-fast hover:text-nav-active-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          href={`/blog/${post.slug}`}
                        >
                          {post.title}
                        </Link>
                      </h2>

                      <p className="text-base leading-relaxed text-muted-foreground">
                        {post.description}
                      </p>

                      {post.tags.length > 0 ? (
                        <ul className="flex flex-wrap gap-2 pt-0.5">
                          {post.tags.map((tag) => {
                            const isActive =
                              normalizedActiveTag?.toLowerCase() === tag.toLowerCase();
                            return (
                              <li key={tag}>
                                <NextLink
                                  aria-label={t("filterByTagAriaLabel", { tag })}
                                  className={
                                    isActive
                                      ? "inline-flex rounded-md border border-nav-active-foreground/30 bg-nav-active px-2.5 py-1 text-xs font-medium text-nav-active-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      : "inline-flex rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors duration-fast hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  }
                                  href={getBlogPageHref(locale, 1, {
                                    tag,
                                    q: normalizedSearchQuery,
                                  })}
                                >
                                  {tag}
                                </NextLink>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}

                      <div className="pt-1">
                        <Link
                          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          href={`/blog/${post.slug}`}
                        >
                          <span>{t("readArticleLabel")}</span>
                          <ArrowRightIcon aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {pagination.totalPages > 1 ? (
                <nav
                  aria-label={t("paginationAriaLabel")}
                  className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8"
                >
                  {pagination.hasPreviousPage ? (
                    <NextLink
                      className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      href={getBlogPageHref(locale, pagination.currentPage - 1, {
                        tag: normalizedActiveTag,
                        q: normalizedSearchQuery,
                      })}
                      rel="prev"
                    >
                      <ArrowLeftIcon aria-hidden="true" className="size-4" />
                      <span>{t("previousPageLabel")}</span>
                    </NextLink>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-border/60 px-4 py-2 text-sm font-medium text-muted-foreground/60"
                    >
                      <ArrowLeftIcon aria-hidden="true" className="size-4" />
                      <span>{t("previousPageLabel")}</span>
                    </span>
                  )}

                  <p
                    aria-current="page"
                    className="text-sm font-medium text-muted-foreground tabular-nums"
                  >
                    {t("pageIndicator", {
                      current: pagination.currentPage,
                      total: pagination.totalPages,
                    })}
                  </p>

                  {pagination.hasNextPage ? (
                    <NextLink
                      className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      href={getBlogPageHref(locale, pagination.currentPage + 1, {
                        tag: normalizedActiveTag,
                        q: normalizedSearchQuery,
                      })}
                      rel="next"
                    >
                      <span>{t("nextPageLabel")}</span>
                      <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </NextLink>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-border/60 px-4 py-2 text-sm font-medium text-muted-foreground/60"
                    >
                      <span>{t("nextPageLabel")}</span>
                      <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </span>
                  )}
                </nav>
              ) : null}
            </>
          )}
        </>
      )}
    </main>
  );
}
