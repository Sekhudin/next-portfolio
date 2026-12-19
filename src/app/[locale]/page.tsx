import {
  ArrowRightIcon,
  BriefcaseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FolderGit2Icon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getExperience, getProfile, getProjects } from "@/lib/content";
import { formatExperienceRange } from "@/lib/format-date";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.home" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        id: "/id",
      },
    },
  };
}

function getSocialIcon(id: string) {
  if (id === "github") {
    return <FolderGit2Icon aria-hidden="true" className="size-4 text-muted-foreground" />;
  }
  if (id === "linkedin") {
    return <BriefcaseIcon aria-hidden="true" className="size-4 text-muted-foreground" />;
  }
  return <ExternalLinkIcon aria-hidden="true" className="size-4 text-muted-foreground" />;
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, profile, experiences, featuredProjects] = await Promise.all([
    getTranslations("HomePage"),
    getProfile(contentLocale),
    getExperience(contentLocale),
    getProjects(contentLocale, { featured: true }),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <section className="grid grid-cols-1 items-start gap-12 pb-10 sm:pt-4 lg:pt-32 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <div className="order-2 space-y-6 lg:order-1">
          <div className="space-y-4">
            <p className="text-sm font-medium tracking-wide text-nav-active-foreground">
              {profile.name} — {profile.role}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              {profile.headline}
            </h1>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {profile.bio}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a className={cn(buttonVariants({ size: "lg" }))} href="/api/cv">
              <DownloadIcon aria-hidden="true" className="size-4" />
              {t("downloadCv")}
            </a>
            <a
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              href={`mailto:${profile.email}`}
            >
              {t("contactCta")}
            </a>
          </div>
        </div>

        <aside className="order-1 w-full space-y-6 lg:order-2 lg:max-w-sm lg:justify-self-end lg:space-y-8">
          <div className="w-full max-w-56 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-nav md:max-w-72 lg:max-w-sm lg:rotate-2">
            <Image
              alt={profile.name}
              className="aspect-square w-full object-cover object-top"
              height={480}
              priority
              sizes="(min-width: 64rem) 24rem, (min-width: 48rem) 18rem, 14rem"
              src={profile.avatar}
              width={480}
            />
          </div>

          <div className="space-y-4 text-sm">
            <ul className="hidden space-y-3 lg:block">
              {profile.socialLinks.map((link) => (
                <li key={link.id}>
                  <a
                    className="inline-flex items-center gap-3 text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    href={link.url}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {getSocialIcon(link.id)}
                    <span>
                      {t("followPrefix")}{" "}
                      <span className="font-medium text-nav-active-foreground">{link.label}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <hr className="hidden border-border lg:block" />

            <div className="flex items-center gap-2 whitespace-nowrap text-xs text-muted-foreground sm:text-sm lg:flex-col lg:items-start lg:gap-2.5 lg:text-sm">
              <p className="order-1 flex items-center gap-3 lg:order-2">
                <MapPinIcon aria-hidden="true" className="hidden size-4 shrink-0 lg:block" />
                <span>{profile.location}</span>
              </p>
              <span
                aria-hidden="true"
                className="order-2 h-3.5 w-px shrink-0 bg-border lg:hidden"
              />
              <a
                className="order-3 inline-flex items-center gap-3 transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:order-1"
                href={`mailto:${profile.email}`}
              >
                <MailIcon aria-hidden="true" className="hidden size-4 shrink-0 lg:block" />
                <span>{profile.email}</span>
              </a>
            </div>
          </div>
        </aside>
      </section>

      <section
        className={cn(
          "mt-20 grid grid-cols-1 gap-12 border-t border-border pt-12",
          featuredProjects.length > 0 && "lg:grid-cols-2 lg:gap-16",
        )}
      >
        <div className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t("experienceSectionTitle")}
            </h2>
            <Link
              className="inline-flex items-center gap-1 text-sm font-medium text-nav-active-foreground hover:underline"
              href="/experience"
            >
              {t("experienceSectionLink")}
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          <ul className="space-y-6">
            {experiences.map((exp) => (
              <li
                className="rounded-xl border border-border/80 bg-card p-5 transition-colors duration-fast"
                key={exp.id}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-foreground">{exp.role}</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatExperienceRange(
                      exp.startDate,
                      exp.endDate,
                      exp.current,
                      contentLocale,
                      t("presentLabel"),
                    )}
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-medium text-muted-foreground">{exp.company}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {exp.summary}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {featuredProjects.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {t("featuredProjectTitle")}
              </h2>
              <Link
                className="inline-flex items-center gap-1 text-sm font-medium text-nav-active-foreground hover:underline"
                href="/projects"
              >
                {t("featuredProjectLink")}
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            <ul className="space-y-6">
              {featuredProjects.map((project) => {
                const summary = project.description.split("\n\n")[0] ?? "";
                const hasLinks = Boolean(project.repositoryUrl || project.webUrl);

                return (
                  <li key={project.id}>
                    <article className="rounded-xl border border-border/80 bg-card p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold text-foreground">{project.title}</h3>
                        <span className="text-xs font-medium text-muted-foreground">
                          {project.year}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {summary}
                      </p>

                      <ul className="mt-4 flex flex-wrap gap-2">
                        {project.technologies.map((tech) => (
                          <li
                            className="rounded-md border border-border/70 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                            key={tech}
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>

                      {hasLinks ? (
                        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/60 pt-4">
                          {project.repositoryUrl ? (
                            <a
                              className="inline-flex items-center gap-2 text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              href={project.repositoryUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              <FolderGit2Icon aria-hidden="true" className="size-4" />
                              <span>{t("repositoryLink")}</span>
                              <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                            </a>
                          ) : null}

                          {project.webUrl ? (
                            <a
                              className="inline-flex items-center gap-2 text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              href={project.webUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              <GlobeIcon aria-hidden="true" className="size-4" />
                              <span>{t("websiteLink")}</span>
                              <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>
    </main>
  );
}
