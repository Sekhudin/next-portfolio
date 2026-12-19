import {
  ArrowUpRightIcon,
  BriefcaseIcon,
  ExternalLinkIcon,
  FolderGit2Icon,
  MailIcon,
  MapPinIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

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

  const t = await getTranslations({ locale, namespace: "Metadata.contact" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/contact`,
      languages: {
        en: "/en/contact",
        id: "/id/contact",
      },
    },
  };
}

function getSocialIcon(id: string) {
  if (id === "github") {
    return <FolderGit2Icon aria-hidden="true" className="size-4" />;
  }
  if (id === "linkedin") {
    return <BriefcaseIcon aria-hidden="true" className="size-4" />;
  }
  return <ExternalLinkIcon aria-hidden="true" className="size-4" />;
}

function formatDisplayUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const pathname = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    return `${url.hostname}${pathname}`;
  } catch {
    return rawUrl;
  }
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, profile] = await Promise.all([
    getTranslations("ContactPage"),
    getProfile(contentLocale),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      {/* Top section — Full-width introduction */}
      <section aria-labelledby="contact-intro-heading" className="space-y-4 pt-4 lg:pt-8">
        <h1
          className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
          id="contact-intro-heading"
        >
          {t("primaryHeading")}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {t("subtitle")}
        </p>
      </section>

      {/* Horizontal separator */}
      <hr className="my-10 border-t border-border sm:my-12" />

      {/* Bottom section — Two groups side by side (no vertical divider) */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-start lg:gap-16">
        {/* Group A — Email and primary contact */}
        <section aria-labelledby="contact-email-heading" className="space-y-4">
          <h2
            className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
            id="contact-email-heading"
          >
            <MailIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{t("emailLabel")}</span>
          </h2>

          <div>
            <a
              aria-label={t("emailAriaLabel", { email: profile.email })}
              className="group inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-sm text-2xl font-semibold tracking-tight break-all text-foreground transition-colors duration-fast hover:text-nav-active-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:text-3xl"
              href={`mailto:${profile.email}`}
            >
              <span className="underline decoration-border decoration-1 underline-offset-8 transition-colors duration-fast group-hover:decoration-nav-active-foreground">
                {profile.email}
              </span>
              <ArrowUpRightIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-nav-active-foreground"
              />
            </a>
          </div>

          <div className="pt-2">
            <a
              aria-label={t("emailAriaLabel", { email: profile.email })}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-control transition-opacity duration-fast hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              href={`mailto:${profile.email}`}
            >
              <MailIcon aria-hidden="true" className="size-4 shrink-0" />
              <span>{t("emailAction")}</span>
            </a>
          </div>
        </section>

        {/* Group B — Find Me Elsewhere */}
        <section aria-labelledby="contact-secondary-heading" className="space-y-4">
          <h2
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
            id="contact-secondary-heading"
          >
            {t("secondaryHeading")}
          </h2>

          <ul className="space-y-3">
            {profile.socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  aria-label={t("socialAriaLabel", { label: link.label })}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors duration-fast hover:border-foreground/25 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href={link.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background text-muted-foreground transition-colors duration-fast group-hover:text-foreground">
                      {getSocialIcon(link.id)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{link.label}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDisplayUrl(link.url)}
                      </p>
                    </div>
                  </div>
                  <ExternalLinkIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-colors duration-fast group-hover:text-foreground"
                  />
                </a>
              </li>
            ))}
          </ul>

          {profile.location ? (
            <div className="flex items-start gap-2.5 pt-2 text-sm text-muted-foreground">
              <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-0.5">
                <p className="text-xs font-medium tracking-wider uppercase">{t("locationLabel")}</p>
                <p className="text-sm text-foreground/80">{profile.location}</p>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
