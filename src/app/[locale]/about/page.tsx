import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/page-header";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getExperience, getProfile } from "@/lib/content";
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

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, tExp, profile, experiences] = await Promise.all([
    getTranslations("AboutPage"),
    getTranslations("ExperiencePage"),
    getProfile(contentLocale),
    getExperience(contentLocale),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      <div className="mt-12 space-y-16 border-t border-border pt-12">
        <section className="grid grid-cols-1 gap-6 md:grid-cols-[14rem_1fr] md:gap-10">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {t("introHeading")}
          </h2>
          <div className="max-w-2xl space-y-4">
            <p className="text-lg font-medium leading-relaxed text-foreground">
              {profile.headline}
            </p>
            <p className="text-base leading-relaxed text-muted-foreground">{profile.bio}</p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 border-t border-border/70 pt-12 md:grid-cols-[14rem_1fr] md:gap-10">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {t("backgroundHeading")}
          </h2>
          <div className="max-w-2xl space-y-6">
            {experiences.map((exp) => (
              <div className="space-y-1.5" key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-foreground">
                    {exp.role} — {exp.company}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {formatExperienceRange(
                      exp.startDate,
                      exp.endDate,
                      exp.current,
                      contentLocale,
                      tExp("presentLabel"),
                    )}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{exp.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 border-t border-border/70 pt-12 md:grid-cols-[14rem_1fr] md:gap-10">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {t("interestsHeading")}
          </h2>
          <div className="max-w-2xl space-y-4">
            <p className="text-sm text-muted-foreground">{t("interestsNote")}</p>
            <ul className="flex flex-wrap gap-2.5">
              {profile.interests.map((interest) => (
                <li
                  className="rounded-lg border border-border/80 bg-card px-3.5 py-2 text-sm font-medium text-foreground"
                  key={interest}
                >
                  {interest}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="space-y-10 border-t border-border/70 pt-12">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t("skillsHeading")}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("skillsDescription")}
            </p>
          </div>

          <div className="space-y-10">
            {profile.skills.map((group) => (
              <div className="space-y-5" key={group.id}>
                <div className="flex items-center gap-4">
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  <h3 className="rounded-lg border border-dashed border-border px-4 py-1.5 text-sm font-semibold text-foreground">
                    {group.category}
                  </h3>
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>

                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((skill) => (
                    <li
                      className="rounded-xl border border-border/80 bg-card px-4 py-3.5 transition-colors duration-fast hover:border-border"
                      key={skill}
                    >
                      <p className="text-sm font-semibold text-foreground">{skill}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{group.category}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 border-t border-border/70 pt-12 md:grid-cols-[14rem_1fr] md:gap-10">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {t("educationHeading")}
          </h2>
          <ul className="max-w-2xl space-y-5">
            {profile.education.map((edu) => (
              <li className="space-y-1" key={edu.id}>
                <h3 className="text-base font-semibold text-foreground">{edu.degree}</h3>
                <p className="text-sm text-muted-foreground">{edu.institution}</p>
                {edu.period ? <p className="text-xs text-muted-foreground">{edu.period}</p> : null}
                {edu.gpa ? (
                  <p className="text-sm font-medium text-foreground">
                    {t("gpaLabel")}: {edu.gpa}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        {profile.certifications && profile.certifications.length > 0 ? (
          <section className="grid grid-cols-1 gap-6 border-t border-border/70 pt-12 md:grid-cols-[14rem_1fr] md:gap-10">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {t("certificationsHeading")}
            </h2>
            <ul className="max-w-2xl space-y-4">
              {profile.certifications.map((cert) => (
                <li
                  className="rounded-xl border border-border/80 bg-card px-4 py-3.5"
                  key={cert.id}
                >
                  <p className="text-xs font-medium text-muted-foreground">{cert.issuer}</p>
                  <h3 className="mt-0.5 text-sm font-semibold text-foreground">{cert.title}</h3>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
