import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/page-header";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getExperience } from "@/lib/content";
import { formatExperienceRange } from "@/lib/format-date";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.experience" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/experience`,
      languages: {
        en: "/en/experience",
        id: "/id/experience",
      },
    },
  };
}

export default async function ExperiencePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, experiences] = await Promise.all([
    getTranslations("ExperiencePage"),
    getExperience(contentLocale),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      <div className="mt-12 divide-y divide-border border-t border-border">
        {experiences.map((exp) => (
          <article
            className="grid grid-cols-1 gap-6 py-10 md:grid-cols-[15rem_1fr] md:gap-10"
            key={exp.id}
          >
            <div className="space-y-1.5 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">
                {formatExperienceRange(
                  exp.startDate,
                  exp.endDate,
                  exp.current,
                  contentLocale,
                  t("presentLabel"),
                )}
              </p>
              {exp.location ? <p>{exp.location}</p> : null}
            </div>

            <div className="max-w-2xl space-y-5">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">{exp.role}</h2>
                <p className="mt-0.5 text-sm font-medium text-nav-active-foreground">
                  {exp.company}
                </p>
              </div>

              <p className="text-base leading-relaxed text-muted-foreground">{exp.summary}</p>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {t("responsibilitiesLabel")}
                </h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/90">
                  {exp.responsibilities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {exp.technologies.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {t("technologiesLabel")}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {exp.technologies.map((tech) => (
                      <li
                        className="rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                        key={tech}
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
