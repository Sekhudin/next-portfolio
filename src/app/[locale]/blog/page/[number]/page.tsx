import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BlogListView } from "@/components/blog-list-view";
import { LocaleAvailability } from "@/components/locale-availability-provider";
import { routing } from "@/i18n/routing";
import {
  BLOG_PAGE_SIZE,
  type ContentLocale,
  getAllBlogPosts,
  getBlogTags,
  getPaginatedBlogPosts,
  SUPPORTED_LOCALES,
} from "@/lib/content";

function readSingleParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    const trimmed = value[0].trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

function parsePageNumber(raw: string): number | null {
  if (!POSITIVE_INT_PATTERN.test(raw)) {
    return null;
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 2) {
    return null;
  }
  return value;
}

export async function generateStaticParams() {
  const params: { locale: ContentLocale; number: string }[] = [];

  for (const locale of SUPPORTED_LOCALES) {
    const firstPage = await getPaginatedBlogPosts(locale, { page: 1, pageSize: BLOG_PAGE_SIZE });
    for (let page = 2; page <= firstPage.totalPages; page++) {
      params.push({ locale, number: String(page) });
    }
  }

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; number: string }>;
}): Promise<Metadata> {
  const { locale, number } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const page = parsePageNumber(number);
  if (page === null) {
    return {};
  }

  const contentLocale = locale as ContentLocale;
  const pagination = await getPaginatedBlogPosts(contentLocale, { page, pageSize: BLOG_PAGE_SIZE });
  if (pagination.totalItems === 0 || page > pagination.totalPages) {
    return {};
  }

  const [tMeta, tBlog, localeChecks] = await Promise.all([
    getTranslations({ locale, namespace: "Metadata.blog" }),
    getTranslations({ locale, namespace: "BlogPage" }),
    Promise.all(
      SUPPORTED_LOCALES.map(async (candidateLocale) => {
        const result = await getPaginatedBlogPosts(candidateLocale, {
          page: 1,
          pageSize: BLOG_PAGE_SIZE,
        });
        return result.totalItems > 0 && result.totalPages >= page ? candidateLocale : null;
      }),
    ),
  ]);

  const languages: Partial<Record<ContentLocale, string>> = {};
  for (const availableLocale of localeChecks) {
    if (availableLocale) {
      languages[availableLocale] = `/${availableLocale}/blog/page/${page}`;
    }
  }

  return {
    title: `${tBlog("pageIndicator", { current: page, total: pagination.totalPages })} — ${tMeta("title")}`,
    description: tMeta("description"),
    alternates: {
      canonical: `/${locale}/blog/page/${page}`,
      languages,
    },
  };
}

export default async function BlogPaginationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; number: string }>;
  searchParams: Promise<{ tag?: string | string[]; q?: string | string[] }>;
}) {
  const { locale, number } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const page = parsePageNumber(number);
  if (page === null) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;
  const resolvedSearchParams = await searchParams;
  const activeTag = readSingleParam(resolvedSearchParams.tag);
  const searchQuery = readSingleParam(resolvedSearchParams.q);

  const [allPosts, pagination, tags, localeChecks] = await Promise.all([
    getAllBlogPosts(contentLocale),
    getPaginatedBlogPosts(contentLocale, {
      page,
      pageSize: BLOG_PAGE_SIZE,
      tag: activeTag,
      query: searchQuery,
    }),
    getBlogTags(contentLocale),
    Promise.all(
      SUPPORTED_LOCALES.map(async (candidateLocale) => {
        const result = await getPaginatedBlogPosts(candidateLocale, {
          page: 1,
          pageSize: BLOG_PAGE_SIZE,
          tag: activeTag,
          query: searchQuery,
        });
        return result.totalItems > 0 && result.totalPages >= page ? candidateLocale : null;
      }),
    ),
  ]);

  if (pagination.totalItems === 0 || page > pagination.totalPages) {
    notFound();
  }

  const availableLocales = localeChecks.filter(
    (candidate): candidate is ContentLocale => candidate !== null,
  );

  return (
    <>
      <LocaleAvailability locales={availableLocales} />
      <BlogListView
        activeTag={activeTag}
        hasAnyPosts={allPosts.length > 0}
        locale={contentLocale}
        pagination={pagination}
        searchQuery={searchQuery}
        tags={tags}
      />
    </>
  );
}
