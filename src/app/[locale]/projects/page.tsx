import { ExternalLinkIcon, FolderGit2Icon, GlobeIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ExpandableDescription } from "@/components/expandable-description";
import { PageHeader } from "@/components/page-header";
import { routing } from "@/i18n/routing";
import { type ContentLocale, getProjects } from "@/lib/content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata.projects" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/projects`,
      languages: {
        en: "/en/projects",
        id: "/id/projects",
      },
    },
  };
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const contentLocale = locale as ContentLocale;

  const [t, projects] = await Promise.all([
    getTranslations("ProjectsPage"),
    getProjects(contentLocale),
  ]);

  return (
    <main className="mx-auto max-w-shell px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
      <PageHeader description={t("subtitle")} title={t("title")} />

      <div className="mt-12 divide-y divide-border border-t border-border">
        {projects.map((project) => {
          const paragraphs = project.description
            .split("\n\n")
            .map((paragraph) => paragraph.trim())
            .filter(Boolean);
          const hasLinks = Boolean(project.repositoryUrl || project.webUrl);

          return (
            <article
              className="grid grid-cols-1 gap-6 py-10 md:grid-cols-[15rem_1fr] md:gap-10"
              key={project.id}
            >
              <div className="space-y-1.5 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{project.year}</p>
                <p>{t("projectTypeLabel")}</p>
              </div>

              <div className="max-w-2xl space-y-5">
                <div className="flex items-center gap-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-control">
                    <FolderGit2Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h2 className="text-xl font-semibold tracking-tight text-foreground">
                        {project.title}
                      </h2>
                      {project.featured ? (
                        <span className="rounded-full bg-nav-active px-3 py-1 text-xs font-medium text-nav-active-foreground">
                          {t("featuredLabel")}
                        </span>
                      ) : null}
                    </div>
                    {project.license ? (
                      <p className="text-xs text-muted-foreground">
                        {t("licenseLabel")}: {project.license}
                      </p>
                    ) : null}
                  </div>
                </div>

                <ExpandableDescription
                  id={`project-description-${project.id}`}
                  paragraphs={paragraphs}
                  seeLessLabel={t("seeLessLabel")}
                  seeMoreLabel={t("seeMoreLabel")}
                />

                <ul className="flex flex-wrap gap-2 pt-1">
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
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
                    {project.repositoryUrl ? (
                      <a
                        aria-label={t("repositoryAriaLabel", { title: project.title })}
                        className="inline-flex items-center gap-2 text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        href={project.repositoryUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <FolderGit2Icon aria-hidden="true" className="size-4" />
                        <span>{t("repositoryLabel")}</span>
                        <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                      </a>
                    ) : null}

                    {project.webUrl ? (
                      <a
                        aria-label={t("websiteAriaLabel", { title: project.title })}
                        className="inline-flex items-center gap-2 text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        href={project.webUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        <GlobeIcon aria-hidden="true" className="size-4" />
                        <span>{t("websiteLabel")}</span>
                        <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
