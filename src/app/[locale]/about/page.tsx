import {
  BlocksIcon,
  ExternalLinkIcon,
  GitBranchIcon,
  NetworkIcon,
  TerminalIcon,
  WrenchIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/page-header";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getProfile } from "@/lib/content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.about" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/about`,
      languages: {
        en: "/en/about",
        id: "/id/about",
      },
    },
  };
}

function getInterestIcon(id: string) {
  if (id === "open-source") {
    return <GitBranchIcon aria-hidden="true" className="size-4" />;
  }
  if (id === "nix-linux") {
    return <TerminalIcon aria-hidden="true" className="size-4" />;
  }
  if (id === "tooling") {
    return <WrenchIcon aria-hidden="true" className="size-4" />;
  }
  if (id === "architecture") {
    return <NetworkIcon aria-hidden="true" className="size-4" />;
  }
  return <BlocksIcon aria-hidden="true" className="size-4" />;
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, profile] = await Promise.all([getTranslations("AboutPage"), getProfile(contentLocale)]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      <div className="mt-12 space-y-16 border-t border-border pt-12">
        <section
          aria-labelledby="who-am-i-heading"
          className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:gap-12"
        >
          <div className="w-full max-w-44 shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-nav md:max-w-56 lg:max-w-64 lg:rotate-2">
            <Image
              alt={profile.name}
              className="aspect-square w-full object-cover object-top"
              height={256}
              priority
              sizes="(min-width: 64rem) 16rem, (min-width: 48rem) 14rem, 11rem"
              src={profile.avatar}
              width={256}
            />
          </div>

          <div className="max-w-2xl space-y-5">
            <h2
              className="border-l-2 border-foreground/30 pl-4 text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              id="who-am-i-heading"
            >
              {t("aboutHeading")}
            </h2>

            <div className="space-y-4 text-base leading-relaxed text-muted-foreground">
              <p>{t("aboutParagraphOne")}</p>
              <p>{t("aboutParagraphTwo")}</p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="engineering-interests-heading"
          className="border-t border-border/70 pt-12"
        >
          <h2
            className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            id="engineering-interests-heading"
          >
            {t("interestsHeading")}
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("interestsNote")}
          </p>

          <ul className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {profile.interests.map((interest) => (
              <li
                className="rounded-xl border border-border/80 bg-card p-4 sm:p-5"
                key={interest.id}
              >
                <span className="flex size-9 items-center justify-center rounded-full border border-border bg-background text-nav-active-foreground shadow-control">
                  {getInterestIcon(interest.id)}
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-foreground sm:text-base">
                  {interest.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {interest.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="tools-technologies-heading"
          className="border-t border-border/70 pt-12"
        >
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              id="tools-technologies-heading"
            >
              {t("skillsHeading")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("skillsDescription")}
            </p>
          </div>

          <div className="mt-9 space-y-8">
            {profile.skills.map((group) => (
              <div className="space-y-4" key={group.id}>
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-linear-to-l from-border to-transparent"
                  />
                  <h3 className="rounded-lg border border-dashed border-border px-3.5 py-1 text-xs font-semibold text-foreground sm:text-sm">
                    {group.category}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-linear-to-r from-border to-transparent"
                  />
                </div>

                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((skill) => (
                    <li key={skill.id}>
                      <a
                        aria-label={t("skillDocsAriaLabel", { name: skill.name })}
                        className="group flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3.5 py-2.5 transition-colors duration-fast hover:border-foreground/25 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        href={skill.url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug text-foreground">
                            {skill.name}
                          </p>
                          <p className="text-xs leading-snug text-muted-foreground">
                            {skill.subtitle}
                          </p>
                        </div>
                        <ExternalLinkIcon
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-muted-foreground/50 transition-colors duration-fast group-hover:text-nav-active-foreground group-focus-visible:text-nav-active-foreground"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
