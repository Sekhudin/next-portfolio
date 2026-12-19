import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LocaleAvailability } from "@/components/locale-availability-provider";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  type ContentLocale,
  ContentNotFoundError,
  getAllGalleryItems,
  getGalleryItemBySlug,
  SUPPORTED_LOCALES,
} from "@/lib/content";
import { formatIsoDate } from "@/lib/format-date";

export async function generateStaticParams() {
  const params: { locale: ContentLocale; slug: string }[] = [];

  for (const locale of SUPPORTED_LOCALES) {
    const items = await getAllGalleryItems(locale);
    for (const item of items) {
      params.push({ locale, slug: item.slug });
    }
  }

  return params;
}

async function loadGalleryItem(locale: ContentLocale, slug: string) {
  try {
    return await getGalleryItemBySlug(locale, slug);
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
  const item = await loadGalleryItem(contentLocale, slug);
  if (!item) {
    return {};
  }

  const languages: Partial<Record<ContentLocale, string>> = {};
  for (const availableLocale of item.availableLocales) {
    languages[availableLocale] = `/${availableLocale}/gallery/${item.slug}`;
  }

  return {
    title: `${item.title} — Sekhudin`,
    description: item.caption,
    alternates: {
      canonical: `/${locale}/gallery/${item.slug}`,
      languages,
    },
  };
}

export default async function GalleryDetailPage({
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

  const [t, item] = await Promise.all([
    getTranslations("GalleryPage"),
    loadGalleryItem(contentLocale, slug),
  ]);

  if (!item) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <LocaleAvailability locales={item.availableLocales} />

      <article className="mx-auto max-w-4xl">
        <div className="mb-8">
          <Link
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/gallery"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            <span>{t("backToGalleryLabel")}</span>
          </Link>
        </div>

        <figure className="space-y-8">
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-muted/20">
            <Image
              alt={item.alt}
              className="mx-auto h-auto max-h-[80vh] w-full object-contain"
              height={item.height}
              priority
              sizes="(min-width: 64rem) 56rem, 100vw"
              src={item.imagePath}
              width={item.width}
            />
          </div>

          <figcaption className="space-y-5 border-t border-border pt-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {item.title}
              </h1>
              {item.featured ? (
                <span className="rounded-full bg-nav-active px-3 py-1 text-xs font-medium text-nav-active-foreground">
                  {t("featuredLabel")}
                </span>
              ) : null}
            </div>

            {item.caption ? (
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {item.caption}
              </p>
            ) : null}

            <dl className="flex flex-wrap gap-x-8 gap-y-4 pt-1 text-sm">
              {item.category ? (
                <div>
                  <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {t("categoryLabel")}
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">{item.category}</dd>
                </div>
              ) : null}

              {item.takenAt ? (
                <div>
                  <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {t("takenAtLabel")}
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    <time dateTime={item.takenAt}>
                      {formatIsoDate(item.takenAt, contentLocale)}
                    </time>
                  </dd>
                </div>
              ) : null}
            </dl>
          </figcaption>
        </figure>
      </article>
    </main>
  );
}
