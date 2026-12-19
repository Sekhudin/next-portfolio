import { ExternalLinkIcon, FolderGit2Icon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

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

      <div className="mt-12 border-t border-border pt-12">
        <div
          className={
            projects.length === 1
              ? "max-w-3xl lg:ml-auto"
              : "grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          }
        >
          {projects.map((project) => {
            const paragraphs = project.description
              .split("\n\n")
              .map((paragraph) => paragraph.trim())
              .filter(Boolean);

            return (
              <article
                className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 sm:p-8"
                key={project.id}
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-control">
                        <FolderGit2Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-foreground">
                          {project.title}
                        </h2>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>
                            {t("yearLabel")}: {project.year}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t("licenseLabel")}: {t("licenseValue")}
                          </span>
                        </div>
                      </div>
                    </div>

                    {project.featured ? (
                      <span className="rounded-full bg-nav-active px-3 py-1 text-xs font-medium text-nav-active-foreground">
                        {t("featuredLabel")}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>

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
                </div>

                {project.repositoryUrl ? (
                  <div className="mt-6 border-t border-border/70 pt-5">
                    <a
                      className="inline-flex items-center gap-2 text-sm font-medium text-nav-active-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      href={project.repositoryUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <FolderGit2Icon aria-hidden="true" className="size-4" />
                      <span>{t("repositoryLabel")}</span>
                      <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                    </a>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
