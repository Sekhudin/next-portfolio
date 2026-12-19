import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LocaleAvailability } from "@/components/locale-availability-provider";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  type ContentLocale,
  ContentNotFoundError,
  getAllBlogPosts,
  getBlogPageHref,
  getBlogPostBySlug,
  SUPPORTED_LOCALES,
} from "@/lib/content";
import { formatIsoDate } from "@/lib/format-date";

export async function generateStaticParams() {
  const params: { locale: ContentLocale; slug: string }[] = [];

  for (const locale of SUPPORTED_LOCALES) {
    const posts = await getAllBlogPosts(locale);
    for (const post of posts) {
      params.push({ locale, slug: post.slug });
    }
  }

  return params;
}

async function loadPost(locale: ContentLocale, slug: string) {
  try {
    return await getBlogPostBySlug(locale, slug);
  } catch (error) {
    if (error instanceof ContentNotFoundError) {
      return null;
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const contentLocale = locale as ContentLocale;
  const post = await loadPost(contentLocale, slug);
  if (!post) {
    return {};
  }

  const languages: Partial<Record<ContentLocale, string>> = {};
  for (const availableLocale of post.availableLocales) {
    languages[availableLocale] = `/${availableLocale}/blog/${post.slug}`;
  }

  return {
    title: `${post.title} — Sekhudin`,
    description: post.description,
    alternates: {
      canonical: `/${locale}/blog/${post.slug}`,
      languages,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, post] = await Promise.all([getTranslations("BlogPage"), loadPost(contentLocale, slug)]);

  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <LocaleAvailability locales={post.availableLocales} />

      <article className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/blog"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            <span>{t("backToBlogLabel")}</span>
          </Link>
        </div>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <p>
              <span>{t("publishedLabel")} </span>
              <time dateTime={post.publishedAt}>
                {formatIsoDate(post.publishedAt, contentLocale)}
              </time>
            </p>
            {post.updatedAt ? (
              <p>
                <span>{t("updatedLabel")} </span>
                <time dateTime={post.updatedAt}>
                  {formatIsoDate(post.updatedAt, contentLocale)}
                </time>
              </p>
            ) : null}
            {post.featured ? (
              <span className="rounded-full bg-nav-active px-3 py-1 text-xs font-medium text-nav-active-foreground">
                {t("featuredLabel")}
              </span>
            ) : null}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {post.title}
          </h1>

          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            {post.description}
          </p>

          {post.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2 pt-1">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <NextLink
                    aria-label={t("filterByTagAriaLabel", { tag })}
                    className="inline-flex rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors duration-fast hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    href={getBlogPageHref(contentLocale, 1, { tag })}
                  >
                    {tag}
                  </NextLink>
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        <div
          className="blog-prose mt-10 border-t border-border pt-10"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML is generated server-side by remark-rehype (allowDangerousHtml: false) with URL protocol sanitization and inline event stripping in src/lib/content/markdown.ts
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />
      </article>
    </main>
  );
}
