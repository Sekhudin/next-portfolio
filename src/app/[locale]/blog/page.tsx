import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BlogListView } from "@/components/blog-list-view";
import { routing } from "@/i18n/routing";
import {
  BLOG_PAGE_SIZE,
  type ContentLocale,
  getAllBlogPosts,
  getBlogTags,
  getPaginatedBlogPosts,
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.blog" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/blog`,
      languages: {
        en: "/en/blog",
        id: "/id/blog",
      },
    },
  };
}

export default async function BlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string | string[]; q?: string | string[] }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;
  const resolvedSearchParams = await searchParams;
  const activeTag = readSingleParam(resolvedSearchParams.tag);
  const searchQuery = readSingleParam(resolvedSearchParams.q);

  const [allPosts, pagination, tags] = await Promise.all([
    getAllBlogPosts(contentLocale),
    getPaginatedBlogPosts(contentLocale, {
      page: 1,
      pageSize: BLOG_PAGE_SIZE,
      tag: activeTag,
      query: searchQuery,
    }),
    getBlogTags(contentLocale),
  ]);

  return (
    <BlogListView
      activeTag={activeTag}
      hasAnyPosts={allPosts.length > 0}
      locale={contentLocale}
      pagination={pagination}
      searchQuery={searchQuery}
      tags={tags}
    />
  );
}
