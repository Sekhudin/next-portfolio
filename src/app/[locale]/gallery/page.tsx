import { CameraIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/page-header";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getAllGalleryItems } from "@/lib/content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.gallery" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/gallery`,
      languages: {
        en: "/en/gallery",
        id: "/id/gallery",
      },
    },
  };
}

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, items] = await Promise.all([
    getTranslations("GalleryPage"),
    getAllGalleryItems(contentLocale),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      {items.length === 0 ? (
        <section
          aria-labelledby="gallery-empty-heading"
          className="mt-12 border-t border-border pt-14 pb-8"
        >
          <div className="mx-auto max-w-md space-y-4 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-control">
              <CameraIcon aria-hidden="true" className="size-5" />
            </span>
            <h2
              className="text-xl font-semibold tracking-tight text-foreground"
              id="gallery-empty-heading"
            >
              {t("emptyTitle")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("emptyDescription")}
            </p>
          </div>
        </section>
      ) : (
        <section aria-label={t("title")} className="mt-12 border-t border-border pt-10">
          <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {items.map((item) => (
              <Link
                className="group mb-6 block break-inside-avoid overflow-hidden rounded-xl border border-border/80 bg-muted/30 transition-colors duration-fast hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                href={`/gallery/${item.slug}`}
                key={item.slug}
              >
                <Image
                  alt={item.alt}
                  className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.02]"
                  height={item.height}
                  sizes="(min-width: 64rem) 33vw, (min-width: 48rem) 50vw, 100vw"
                  src={item.imagePath}
                  width={item.width}
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
