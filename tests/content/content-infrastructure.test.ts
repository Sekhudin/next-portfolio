import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import sharp from "sharp";

import {
  BLOG_PAGE_SIZE,
  blogFrontmatterSchema,
  ContentNotFoundError,
  ContentValidationError,
  experienceCollectionSchema,
  galleryFrontmatterSchema,
  getAllBlogPosts,
  getAllGalleryItems,
  getBlogPageHref,
  getBlogPostBySlug,
  getBlogTags,
  getExperience,
  getGalleryItemBySlug,
  getPaginatedBlogPosts,
  getProfile,
  getProjects,
  paginateItems,
  profileSchema,
  projectsCollectionSchema,
  renderMarkdownToHtml,
  resolveBlogImageSrc,
  syncAllAssets,
  syncBlogImages,
  syncGalleryImages,
} from "../../src/lib/content/index.ts";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "next-portfolio-m6-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe("Content schemas", () => {
  it("validates profile, experience, projects, blog, and gallery schemas strictly", () => {
    const validProfile = profileSchema.safeParse({
      id: "profile-main",
      name: "Alex Doe",
      role: "Software Engineer",
      headline: "Building reliable web software.",
      bio: "Focused on TypeScript and Next.js.",
      location: "Jakarta, Indonesia",
      avatar: "/profile.webp",
      email: "alex@example.com",
      socialLinks: [{ id: "github", label: "GitHub", url: "https://github.com/example" }],
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "https://www.typescriptlang.org/",
            },
          ],
        },
      ],
      interests: [
        {
          id: "open-source",
          title: "Open-source Development",
          description: "Exploring and contributing to open-source tools.",
        },
      ],
    });
    assert.equal(validProfile.success, true);

    const unknownFieldProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      extraField: "not-allowed",
    });
    assert.equal(unknownFieldProfile.success, false);

    const educationRejectedProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      education: [],
    });
    assert.equal(educationRejectedProfile.success, false);

    const certificationsRejectedProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      certifications: [],
    });
    assert.equal(certificationsRejectedProfile.success, false);

    const personalQuoteRejectedProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      personalQuote: "Hey, I use Nix BTW!",
    });
    assert.equal(personalQuoteRejectedProfile.success, false);

    const longSubtitleProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "One two three four five six seven",
              url: "https://www.typescriptlang.org/",
            },
          ],
        },
      ],
    });
    assert.equal(longSubtitleProfile.success, false);

    const invalidSkillUrlProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "not-a-url",
            },
          ],
        },
      ],
    });
    assert.equal(invalidSkillUrlProfile.success, false);

    const nonHttpSkillUrlProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "javascript:alert(1)",
            },
          ],
        },
      ],
    });
    assert.equal(nonHttpSkillUrlProfile.success, false);

    const duplicateInterestIdProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      interests: [
        { id: "open-source", title: "One", description: "First" },
        { id: "open-source", title: "Two", description: "Second" },
      ],
    });
    assert.equal(duplicateInterestIdProfile.success, false);

    const duplicateSkillGroupIdProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "java",
              name: "Java",
              subtitle: "Object-oriented programming language",
              url: "https://dev.java/",
            },
          ],
        },
        {
          id: "languages",
          category: "More Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "https://www.typescriptlang.org/",
            },
          ],
        },
      ],
    });
    assert.equal(duplicateSkillGroupIdProfile.success, false);

    const duplicateSkillItemIdProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      skills: [
        {
          id: "languages",
          category: "Languages",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "https://www.typescriptlang.org/",
            },
          ],
        },
        {
          id: "frontend",
          category: "Frontend",
          items: [
            {
              id: "typescript",
              name: "TypeScript",
              subtitle: "Typed superset of JavaScript",
              url: "https://www.typescriptlang.org/",
            },
          ],
        },
      ],
    });
    assert.equal(duplicateSkillItemIdProfile.success, false);

    const duplicateExp = experienceCollectionSchema.safeParse({
      items: [
        {
          id: "dup-id",
          company: "Acme",
          role: "Engineer",
          startDate: "2023-01-01",
          endDate: null,
          current: true,
          summary: "Work",
          responsibilities: ["Code"],
          achievements: ["Ship"],
          technologies: ["TS"],
        },
        {
          id: "dup-id",
          company: "Beta",
          role: "Engineer",
          startDate: "2022-01-01",
          endDate: "2022-12-31",
          current: false,
          summary: "Work",
          responsibilities: ["Code"],
          achievements: ["Ship"],
          technologies: ["TS"],
        },
      ],
    });
    assert.equal(duplicateExp.success, false);

    const invalidDateBlog = blogFrontmatterSchema.safeParse({
      title: "Test",
      description: "Desc",
      publishedAt: "2026-02-30",
      tags: [],
      featured: false,
      draft: false,
    });
    assert.equal(invalidDateBlog.success, false);

    const validYearMonthExp = experienceCollectionSchema.safeParse({
      items: [
        {
          id: "ym-exp",
          company: "Acme",
          role: "Engineer",
          startDate: "2024-10",
          endDate: "2025-10",
          current: false,
          summary: "Work",
          responsibilities: ["Code"],
          achievements: [],
          technologies: ["TS"],
        },
      ],
    });
    assert.equal(validYearMonthExp.success, true);

    const invalidMonthExp = experienceCollectionSchema.safeParse({
      items: [
        {
          id: "bad-month",
          company: "Acme",
          role: "Engineer",
          startDate: "2024-13",
          endDate: null,
          current: true,
          summary: "Work",
          responsibilities: ["Code"],
          achievements: [],
          technologies: ["TS"],
        },
      ],
    });
    assert.equal(invalidMonthExp.success, false);

    const validProjects = projectsCollectionSchema.safeParse({
      items: [
        {
          id: "proj-neither",
          title: "Portfolio",
          description: "Personal site",
          technologies: ["Next.js"],
          featured: true,
          year: 2026,
        },
        {
          id: "proj-repo-only",
          title: "Repo Only",
          description: "Source only",
          technologies: ["TypeScript"],
          repositoryUrl: "https://github.com/example/repo",
          featured: false,
          year: 2026,
        },
        {
          id: "proj-web-only",
          title: "Web Only",
          description: "Live site only",
          technologies: ["React"],
          webUrl: "https://example.com/",
          featured: false,
          year: 2026,
        },
        {
          id: "proj-both",
          title: "Both URLs",
          description: "Source and website",
          technologies: ["Next.js"],
          repositoryUrl: "https://github.com/example/both",
          webUrl: "https://both.example.com/",
          license: "MIT",
          featured: true,
          year: 2026,
        },
      ],
    });
    assert.equal(validProjects.success, true);

    const invalidLicenseProjects = projectsCollectionSchema.safeParse({
      items: [
        {
          id: "proj-bad-license",
          title: "Bad License",
          description: "Empty license",
          technologies: ["Next.js"],
          license: "   ",
          featured: false,
          year: 2026,
        },
      ],
    });
    assert.equal(invalidLicenseProjects.success, false);

    const invalidRepoUrlProjects = projectsCollectionSchema.safeParse({
      items: [
        {
          id: "proj-bad-repo",
          title: "Bad Repo",
          description: "Invalid repositoryUrl",
          technologies: ["Next.js"],
          repositoryUrl: "not-a-url",
          featured: false,
          year: 2026,
        },
      ],
    });
    assert.equal(invalidRepoUrlProjects.success, false);

    const invalidWebUrlProjects = projectsCollectionSchema.safeParse({
      items: [
        {
          id: "proj-bad-web",
          title: "Bad Web",
          description: "Invalid webUrl",
          technologies: ["Next.js"],
          webUrl: "javascript:alert(1)",
          featured: false,
          year: 2026,
        },
      ],
    });
    assert.equal(invalidWebUrlProjects.success, false);
  });

  it("rejects inconsistent gallery locale keys", () => {
    const inconsistent = galleryFrontmatterSchema.safeParse({
      title: { en: "Morning", id: "Pagi" },
      alt: { en: "Sunlight" },
      caption: { en: "Quiet", id: "Tenang" },
      category: "daily-life",
      takenAt: "2026-12-16",
      featured: false,
      draft: false,
    });
    assert.equal(inconsistent.success, false);
  });
});

describe("JSON collection loaders & missing translations", () => {
  it("loads valid localized JSON and throws ContentNotFoundError without silent fallback", async () => {
    const baseDir = await createTempDir();
    await fs.mkdir(path.join(baseDir, "profile"), { recursive: true });
    await fs.mkdir(path.join(baseDir, "experience"), { recursive: true });
    await fs.mkdir(path.join(baseDir, "projects"), { recursive: true });

    await fs.writeFile(
      path.join(baseDir, "profile", "en.json"),
      JSON.stringify({
        id: "profile-main",
        name: "Alex Doe",
        role: "Engineer",
        headline: "Headline",
        bio: "Bio",
        location: "Remote",
        avatar: "/profile.webp",
        email: "alex@example.com",
        socialLinks: [],
        skills: [],
        interests: [],
      }),
    );

    const enProfile = await getProfile("en", { baseDir });
    assert.equal(enProfile.name, "Alex Doe");

    await assert.rejects(() => getProfile("id", { baseDir }), ContentNotFoundError);
    await assert.rejects(() => getExperience("en", { baseDir }), ContentNotFoundError);
    await assert.rejects(() => getProjects("id", { baseDir }), ContentNotFoundError);
  });

  it("loads repository profile content consistently across en and id locales", async () => {
    const [enProfile, idProfile] = await Promise.all([getProfile("en"), getProfile("id")]);

    assert.equal(enProfile.avatar, "/profile.webp");
    assert.equal(idProfile.avatar, "/profile.webp");

    assert.equal("personalQuote" in enProfile, false);
    assert.equal("education" in enProfile, false);
    assert.equal("certifications" in enProfile, false);
    assert.equal("personalQuote" in idProfile, false);
    assert.equal("education" in idProfile, false);
    assert.equal("certifications" in idProfile, false);

    assert.deepEqual(
      enProfile.interests.map((item) => item.id),
      ["open-source", "nix-linux", "tooling", "architecture"],
    );
    assert.deepEqual(
      idProfile.interests.map((item) => item.id),
      enProfile.interests.map((item) => item.id),
    );

    const enTools = enProfile.skills.find((group) => group.id === "tools");
    assert.ok(enTools);
    assert.deepEqual(
      enTools.items.map((item) => item.id),
      ["docker", "git", "jest", "linux", "nix"],
    );

    assert.deepEqual(
      enProfile.skills.map((group) => ({
        id: group.id,
        items: group.items.map((item) => ({ id: item.id, name: item.name, url: item.url })),
      })),
      idProfile.skills.map((group) => ({
        id: group.id,
        items: group.items.map((item) => ({ id: item.id, name: item.name, url: item.url })),
      })),
    );

    for (const profile of [enProfile, idProfile]) {
      for (const group of profile.skills) {
        for (const item of group.items) {
          assert.equal(new URL(item.url).pathname, "/");
          const wordCount = item.subtitle.trim().split(/\s+/).filter(Boolean).length;
          assert.ok(wordCount >= 1 && wordCount <= 6, `${item.id} subtitle exceeds 6 words`);
        }
      }
    }
  });

  it("filters projects by featured flag while preserving authored order", async () => {
    const baseDir = await createTempDir();
    await fs.mkdir(path.join(baseDir, "projects"), { recursive: true });

    await fs.writeFile(
      path.join(baseDir, "projects", "en.json"),
      JSON.stringify({
        items: [
          {
            id: "alpha",
            title: "Alpha",
            description: "First featured",
            technologies: ["Nix"],
            featured: true,
            year: 2026,
          },
          {
            id: "beta",
            title: "Beta",
            description: "Non-featured",
            technologies: ["TypeScript"],
            repositoryUrl: "https://github.com/example/beta",
            featured: false,
            year: 2025,
          },
          {
            id: "gamma",
            title: "Gamma",
            description: "Second featured",
            technologies: ["Next.js"],
            webUrl: "https://gamma.example.com/",
            featured: true,
            year: 2024,
          },
        ],
      }),
    );

    const allProjects = await getProjects("en", { baseDir });
    assert.deepEqual(
      allProjects.map((project) => project.id),
      ["alpha", "beta", "gamma"],
    );

    const featuredProjects = await getProjects("en", { baseDir, featured: true });
    assert.deepEqual(
      featuredProjects.map((project) => project.id),
      ["alpha", "gamma"],
    );

    const nonFeaturedProjects = await getProjects("en", { baseDir, featured: false });
    assert.deepEqual(
      nonFeaturedProjects.map((project) => project.id),
      ["beta"],
    );

    await fs.writeFile(
      path.join(baseDir, "projects", "id.json"),
      JSON.stringify({
        items: [
          {
            id: "only-regular",
            title: "Hanya Reguler",
            description: "Bukan pilihan",
            technologies: ["Nix"],
            featured: false,
            year: 2026,
          },
        ],
      }),
    );

    const emptyFeatured = await getProjects("id", { baseDir, featured: true });
    assert.deepEqual(emptyFeatured, []);

    const [repoEn, repoId] = await Promise.all([getProjects("en"), getProjects("id")]);
    assert.deepEqual(
      repoEn.map((project) => ({ id: project.id, featured: project.featured })),
      repoId.map((project) => ({ id: project.id, featured: project.featured })),
    );
  });
});

describe("Blog loader, Markdown/GFM/Shiki, draft filtering, sorting, and pagination", () => {
  it("filters drafts, sorts by publishedAt desc, renders GFM + Shiki, and paginates by 8", async () => {
    const baseDir = await createTempDir();
    const blogsDir = path.join(baseDir, "blogs");

    for (let i = 1; i <= 10; i++) {
      const slug = `post-${String(i).padStart(2, "0")}`;
      const day = String(i).padStart(2, "0");
      const articleDir = path.join(blogsDir, slug);
      await fs.mkdir(articleDir, { recursive: true });
      await fs.writeFile(
        path.join(articleDir, "en.md"),
        `---
title: "Post ${i}"
description: "Description ${i}"
publishedAt: "2026-12-${day}"
tags:
  - ${i % 2 === 0 ? "TypeScript" : "Next.js"}
featured: ${i === 10}
draft: false
---

# Heading ${i}

| Col A | Col B |
| --- | --- |
| 1 | 2 |

\`\`\`ts
const answer: number = 42;
\`\`\`
`,
      );
    }

    // Draft post should never appear
    const draftDir = path.join(blogsDir, "secret-draft");
    await fs.mkdir(draftDir, { recursive: true });
    await fs.writeFile(
      path.join(draftDir, "en.md"),
      `---
title: "Draft"
description: "Hidden"
publishedAt: "2026-12-25"
tags: []
featured: false
draft: true
---
Draft content`,
    );

    const enPosts = await getAllBlogPosts("en", { baseDir });
    assert.equal(enPosts.length, 10);
    assert.equal(enPosts[0].slug, "post-10");
    assert.equal(enPosts[9].slug, "post-01");
    assert.deepEqual(enPosts[0].availableLocales, ["en"]);

    // No silent fallback to English when id.md is missing
    const idPosts = await getAllBlogPosts("id", { baseDir });
    assert.equal(idPosts.length, 0);
    await assert.rejects(
      () => getBlogPostBySlug("id", "post-10", { baseDir }),
      ContentNotFoundError,
    );
    await assert.rejects(
      () => getBlogPostBySlug("en", "secret-draft", { baseDir }),
      ContentNotFoundError,
    );

    // Markdown + GFM + Shiki verification
    const detail = await getBlogPostBySlug("en", "post-10", { baseDir });
    assert.match(detail.contentHtml, /<div class="blog-table-wrap"><table>/);
    assert.match(detail.contentHtml, /class="shiki/);
    assert.match(detail.contentHtml, /<h2>Heading 10<\/h2>/);
    assert.doesNotMatch(detail.contentHtml, /<h1>/);

    // Tags
    const tags = await getBlogTags("en", { baseDir });
    assert.deepEqual(tags, ["Next.js", "TypeScript"]);

    // Pagination (8 per page)
    assert.equal(BLOG_PAGE_SIZE, 8);
    const page1 = await getPaginatedBlogPosts("en", { baseDir, page: 1 });
    assert.equal(page1.items.length, 8);
    assert.equal(page1.totalItems, 10);
    assert.equal(page1.totalPages, 2);
    assert.equal(page1.hasNextPage, true);
    assert.equal(page1.hasPreviousPage, false);

    const page2 = await getPaginatedBlogPosts("en", { baseDir, page: 2 });
    assert.equal(page2.items.length, 2);
    assert.equal(page2.hasNextPage, false);
    assert.equal(page2.hasPreviousPage, true);

    assert.equal(getBlogPageHref("en", 1), "/en/blog");
    assert.equal(getBlogPageHref("id", 2), "/id/blog/page/2");
    assert.equal(
      getBlogPageHref("en", 1, { tag: "Nix", q: "install" }),
      "/en/blog?tag=Nix&q=install",
    );
    assert.equal(getBlogPageHref("id", 2, { tag: "nix" }), "/id/blog/page/2?tag=nix");
    assert.equal(paginateItems([], 1).totalPages, 1);

    // Case-insensitive tag filter and title-only search
    const tagFiltered = await getPaginatedBlogPosts("en", { baseDir, tag: "typescript" });
    assert.equal(tagFiltered.totalItems, 5);

    const queryFiltered = await getPaginatedBlogPosts("en", { baseDir, query: "  post 10  " });
    assert.equal(queryFiltered.totalItems, 1);
    assert.equal(queryFiltered.items[0].slug, "post-10");

    // Must not match description only
    const descOnlyQuery = await getPaginatedBlogPosts("en", { baseDir, query: "Description" });
    assert.equal(descOnlyQuery.totalItems, 0);

    // Combined tag + query filter
    const combined = await getPaginatedBlogPosts("en", {
      baseDir,
      tag: "typescript",
      query: "post 10",
    });
    assert.equal(combined.totalItems, 1);
    assert.equal(combined.items[0].slug, "post-10");

    const combinedMiss = await getPaginatedBlogPosts("en", {
      baseDir,
      tag: "next.js",
      query: "post 10",
    });
    assert.equal(combinedMiss.totalItems, 0);
  });

  it("sanitizes unsafe URLs, wraps tables, preserves GFM features, and normalizes headings", async () => {
    const htmlWithH1 = await renderMarkdownToHtml(`# Title

## Subtitle

[safe](https://example.com)
[mail](mailto:test@example.com)
[rel](/en/blog)
[js](javascript:alert(1))
[vb](vbscript:msgbox(1))
[data](data:text/html,<script>alert(1)</script>)
![bad](javascript:alert(1))

<script>alert(1)</script>

- [x] Done
- [ ] Pending

~~old~~

| A | B |
| - | - |
| 1 | 2 |

\`\`\`ts
const value: number = 1;
\`\`\`
`);

    assert.match(htmlWithH1, /<h2>Title<\/h2>/);
    assert.match(htmlWithH1, /<h3>Subtitle<\/h3>/);
    assert.doesNotMatch(htmlWithH1, /<h1>/);
    assert.match(htmlWithH1, /href="https:\/\/example\.com"/);
    assert.match(htmlWithH1, /href="mailto:test@example\.com"/);
    assert.match(htmlWithH1, /href="\/en\/blog"/);
    assert.doesNotMatch(htmlWithH1, /javascript:/i);
    assert.doesNotMatch(htmlWithH1, /vbscript:/i);
    assert.doesNotMatch(htmlWithH1, /data:text\/html/i);
    assert.doesNotMatch(htmlWithH1, /<script/i);
    assert.match(htmlWithH1, /contains-task-list/);
    assert.match(htmlWithH1, /<del>old<\/del>/);
    assert.match(htmlWithH1, /<div class="blog-table-wrap"><table>/);
    assert.match(htmlWithH1, /--shiki-light:/);
    assert.match(htmlWithH1, /--shiki-dark:/);

    const htmlWithoutH1 = await renderMarkdownToHtml("## Section\n\n### Subsection");
    assert.match(htmlWithoutH1, /<h2>Section<\/h2>/);
    assert.match(htmlWithoutH1, /<h3>Subsection<\/h3>/);
  });

  it("returns empty arrays safely for empty blog and gallery directories", async () => {
    const emptyBaseDir = await createTempDir();
    const emptyOutputDir = path.join(emptyBaseDir, "images", "gallery");
    const [enPosts, idPosts, enGallery, idGallery] = await Promise.all([
      getAllBlogPosts("en", { baseDir: emptyBaseDir }),
      getAllBlogPosts("id", { baseDir: emptyBaseDir }),
      getAllGalleryItems("en", { baseDir: emptyBaseDir, generatedGalleryDir: emptyOutputDir }),
      getAllGalleryItems("id", { baseDir: emptyBaseDir, generatedGalleryDir: emptyOutputDir }),
    ]);
    assert.deepEqual(enPosts, []);
    assert.deepEqual(idPosts, []);
    assert.deepEqual(enGallery, []);
    assert.deepEqual(idGallery, []);
  });

  it("loads the repository blog articles consistently across en and id locales", async () => {
    const [enPosts, idPosts] = await Promise.all([getAllBlogPosts("en"), getAllBlogPosts("id")]);

    assert.equal(enPosts.length, 2);
    assert.equal(idPosts.length, 2);
    assert.deepEqual(
      enPosts.map((post) => post.slug),
      ["installing-nixos", "understanding-nix"],
    );
    assert.deepEqual(
      idPosts.map((post) => post.slug),
      ["installing-nixos", "understanding-nix"],
    );

    const nixOsEn = await getBlogPostBySlug("en", "installing-nixos");
    assert.match(
      nixOsEn.contentHtml,
      /src="\/images\/blog\/installing-nixos\/nixos-install-placeholder\.webp"/,
    );
    assert.match(nixOsEn.contentHtml, /href="https:\/\/nixos\.org\/download\/"/);

    const nixEn = await getBlogPostBySlug("en", "understanding-nix");
    assert.match(nixEn.contentHtml, /class="shiki/);
    assert.match(nixEn.contentHtml, /href="https:\/\/nixos\.org\/manual\/nix\/stable\/"/);
  });

  it("loads the 10 repository gallery samples without invented takenAt dates", async () => {
    const [enGallery, idGallery] = await Promise.all([
      getAllGalleryItems("en"),
      getAllGalleryItems("id"),
    ]);

    assert.equal(enGallery.length, 10);
    assert.equal(idGallery.length, 10);
    for (const item of [...enGallery, ...idGallery]) {
      assert.equal(item.takenAt, undefined);
      assert.equal(item.featured, false);
      assert.match(item.slug, /^sample-gallery-(0[1-9]|10)$/);
      assert.equal(item.imagePath, `/images/gallery/${item.slug}.webp`);
    }
  });
});

describe("Gallery pairing, EXIF geolocation removal, and sync", () => {
  it("strips EXIF GPS metadata, syncs published items without modifying source, and skips drafts", async () => {
    const baseDir = await createTempDir();
    const galleryDir = path.join(baseDir, "gallery");
    const outputDir = path.join(baseDir, "images", "gallery");
    await fs.mkdir(galleryDir, { recursive: true });

    const sourceImagePath = path.join(galleryDir, "city-after-rain.jpg");
    await sharp({
      create: { width: 32, height: 24, channels: 3, background: { r: 30, g: 60, b: 90 } },
    })
      .jpeg()
      .withExif({
        IFD0: { Make: "TestCam" },
        IFD3: { GPSLatitudeRef: "N", GPSLatitude: "6/1 12/1 0/1" },
      })
      .toFile(sourceImagePath);

    const sourceMetaBefore = await sharp(sourceImagePath).metadata();
    assert.ok(sourceMetaBefore.exif, "Expected test source JPEG to contain EXIF");

    await fs.writeFile(
      path.join(galleryDir, "city-after-rain.md"),
      `---
title:
  en: "City After Rain"
  id: "Kota Setelah Hujan"
alt:
  en: "Wet streets reflecting city lights."
  id: "Jalan basah memantulkan lampu kota."
caption:
  en: "Evening walk."
  id: "Jalan sore."
category: "street"
takenAt: "2026-12-16"
featured: true
draft: false
---
`,
    );

    // Draft gallery item should not be synced
    await sharp({
      create: { width: 20, height: 20, channels: 3, background: { r: 10, g: 10, b: 10 } },
    })
      .webp()
      .toFile(path.join(galleryDir, "draft-photo.webp"));
    await fs.writeFile(
      path.join(galleryDir, "draft-photo.md"),
      `---
title:
  en: "Draft Photo"
alt:
  en: "Draft alt"
caption:
  en: "Draft caption"
category: "test"
takenAt: "2026-12-17"
featured: false
draft: true
---
`,
    );

    const syncResult = await syncGalleryImages({ galleryDir, outputDir });
    assert.equal(syncResult.synced.length, 1);
    assert.deepEqual(syncResult.skippedDrafts, ["draft-photo"]);

    // Source still has EXIF untouched
    const sourceMetaAfter = await sharp(sourceImagePath).metadata();
    assert.ok(sourceMetaAfter.exif);

    // Output has NO EXIF metadata
    const syncedMeta = await sharp(syncResult.synced[0].outputPath).metadata();
    assert.equal(syncedMeta.exif, undefined);
    assert.equal(syncedMeta.width, 32);
    assert.equal(syncedMeta.height, 24);

    // Loader reads published items per locale
    const idItems = await getAllGalleryItems("id", { baseDir, generatedGalleryDir: outputDir });
    assert.equal(idItems.length, 1);
    assert.equal(idItems[0].imagePath, "/images/gallery/city-after-rain.jpg");
    assert.equal(idItems[0].title, "Kota Setelah Hujan");

    const idDetail = await getGalleryItemBySlug("id", "city-after-rain", {
      baseDir,
      generatedGalleryDir: outputDir,
    });
    assert.equal(idDetail.slug, "city-after-rain");
    assert.equal(idDetail.alt, "Jalan basah memantulkan lampu kota.");

    // Draft and unknown gallery items throw ContentNotFoundError
    await assert.rejects(
      () => getGalleryItemBySlug("en", "draft-photo", { baseDir, generatedGalleryDir: outputDir }),
      ContentNotFoundError,
    );
    await assert.rejects(
      () => getGalleryItemBySlug("en", "nonexistent", { baseDir, generatedGalleryDir: outputDir }),
      ContentNotFoundError,
    );
  });

  it("throws ContentValidationError on missing pair or duplicate images", async () => {
    const baseDir = await createTempDir();
    const galleryDir = path.join(baseDir, "gallery");
    await fs.mkdir(galleryDir, { recursive: true });

    await fs.writeFile(
      path.join(galleryDir, "orphan.md"),
      `---
title:
  en: "Orphan"
alt:
  en: "Orphan alt"
caption:
  en: "Orphan caption"
category: "test"
takenAt: "2026-12-16"
featured: false
draft: false
---
`,
    );

    await assert.rejects(() => getAllGalleryItems("en", { baseDir }), ContentValidationError);
  });

  it("applies EXIF orientation via rotate() when syncing gallery images", async () => {
    const baseDir = await createTempDir();
    const galleryDir = path.join(baseDir, "gallery");
    const outputDir = path.join(baseDir, "images", "gallery");
    await fs.mkdir(galleryDir, { recursive: true });

    const sourceImagePath = path.join(galleryDir, "rotated-photo.jpg");
    await sharp({
      create: { width: 40, height: 20, channels: 3, background: { r: 100, g: 120, b: 140 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(sourceImagePath);

    await fs.writeFile(
      path.join(galleryDir, "rotated-photo.md"),
      `---
title:
  en: "Rotated Photo"
alt:
  en: "Rotated alt"
caption:
  en: "Rotated caption"
category: "test"
takenAt: "2026-12-16"
featured: false
draft: false
---
`,
    );

    const syncResult = await syncGalleryImages({ galleryDir, outputDir });
    assert.equal(syncResult.synced.length, 1);
    assert.equal(syncResult.synced[0].publicPath, "/images/gallery/rotated-photo.jpg");
    assert.equal(syncResult.synced[0].width, 20);
    assert.equal(syncResult.synced[0].height, 40);

    const outputMeta = await sharp(syncResult.synced[0].outputPath).metadata();
    assert.equal(outputMeta.exif, undefined);
    assert.equal(outputMeta.width, 20);
    assert.equal(outputMeta.height, 40);
  });
});

describe("Blog image synchronization, Markdown URL resolution, and unified asset sync", () => {
  it("syncs multiple blog images per slug, skips articles without images/, copies verbatim, and cleans stale outputs", async () => {
    const baseDir = await createTempDir();
    const blogsDir = path.join(baseDir, "blogs");
    const outputDir = path.join(baseDir, "public", "images", "blog");
    const staticSiblingPath = path.join(baseDir, "public", "images", "static-logo.webp");

    await fs.mkdir(path.join(blogsDir, "post-with-images", "images"), { recursive: true });
    await fs.mkdir(path.join(blogsDir, "post-without-images"), { recursive: true });
    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(staticSiblingPath, Buffer.from("keep-me"));

    const imgOneBytes = Buffer.from("fake-webp-bytes-1");
    const imgTwoBytes = Buffer.from("fake-png-bytes-2");
    await fs.writeFile(path.join(blogsDir, "post-with-images", "images", "one.webp"), imgOneBytes);
    await fs.writeFile(path.join(blogsDir, "post-with-images", "images", "two.png"), imgTwoBytes);
    await fs.writeFile(path.join(blogsDir, "post-with-images", "en.md"), "# Hello");
    await fs.writeFile(path.join(blogsDir, "post-without-images", "en.md"), "# No images");

    // Seed stale files (old flat file and removed article directory)
    await fs.writeFile(path.join(outputDir, "stale-flat.webp"), Buffer.from("stale"));
    await fs.mkdir(path.join(outputDir, "removed-post"), { recursive: true });
    await fs.writeFile(path.join(outputDir, "removed-post", "old.webp"), Buffer.from("old"));

    const result = await syncBlogImages({ blogsDir, outputDir });
    assert.equal(result.synced.length, 2);
    assert.deepEqual(
      result.synced.map((item) => item.publicPath),
      ["/images/blog/post-with-images/one.webp", "/images/blog/post-with-images/two.png"],
    );
    assert.ok(result.removedPaths.includes("stale-flat.webp"));
    assert.ok(result.removedPaths.includes(path.join("removed-post", "old.webp")));
    assert.ok(result.removedPaths.includes("removed-post"));

    // Verify verbatim copy and source untouched
    const copiedOne = await fs.readFile(path.join(outputDir, "post-with-images", "one.webp"));
    const copiedTwo = await fs.readFile(path.join(outputDir, "post-with-images", "two.png"));
    assert.deepEqual(copiedOne, imgOneBytes);
    assert.deepEqual(copiedTwo, imgTwoBytes);
    assert.deepEqual(
      await fs.readFile(path.join(blogsDir, "post-with-images", "images", "one.webp")),
      imgOneBytes,
    );

    // Sibling static file outside generated blog directory is untouched
    assert.deepEqual(await fs.readFile(staticSiblingPath), Buffer.from("keep-me"));

    // Removing a source file cleans up the stale output on next run
    await fs.rm(path.join(blogsDir, "post-with-images", "images", "two.png"));
    const secondRun = await syncBlogImages({ blogsDir, outputDir });
    assert.equal(secondRun.synced.length, 1);
    assert.deepEqual(secondRun.removedPaths, [path.join("post-with-images", "two.png")]);
  });

  it("refuses symlinks escaping the blog source directory", async () => {
    const baseDir = await createTempDir();
    const blogsDir = path.join(baseDir, "blogs");
    const outputDir = path.join(baseDir, "public", "images", "blog");
    const outsideSecret = path.join(baseDir, "outside.webp");

    await fs.mkdir(path.join(blogsDir, "symlink-post", "images"), { recursive: true });
    await fs.writeFile(outsideSecret, Buffer.from("secret"));
    await fs.symlink(outsideSecret, path.join(blogsDir, "symlink-post", "images", "escape.webp"));

    await assert.rejects(() => syncBlogImages({ blogsDir, outputDir }), ContentValidationError);
  });

  it("resolves relative blog image URLs, leaves external/root-relative URLs intact, and rejects path traversal", async () => {
    assert.equal(
      resolveBlogImageSrc("./images/architecture.webp", "my-post"),
      "/images/blog/my-post/architecture.webp",
    );
    assert.equal(
      resolveBlogImageSrc("images/nested/diagram.png", "my-post"),
      "/images/blog/my-post/nested/diagram.png",
    );
    assert.equal(
      resolveBlogImageSrc("https://example.com/photo.webp", "my-post"),
      "https://example.com/photo.webp",
    );
    assert.equal(resolveBlogImageSrc("/images/example.webp", "my-post"), "/images/example.webp");

    assert.throws(
      () => resolveBlogImageSrc("../other-post/images/secret.webp", "my-post"),
      ContentValidationError,
    );
    assert.throws(
      () => resolveBlogImageSrc("./images/../../secret.webp", "my-post"),
      ContentValidationError,
    );
    assert.throws(
      () => resolveBlogImageSrc("./images/%2e%2e/secret.webp", "my-post"),
      ContentValidationError,
    );
    assert.throws(
      () => resolveBlogImageSrc("..\\other\\images\\a.webp", "my-post"),
      ContentValidationError,
    );

    const rendered = await renderMarkdownToHtml(
      `![Local](./images/local.webp)
![External](https://example.com/remote.webp)
![Root](/images/static.webp)`,
      { blogSlug: "sample-post" },
    );
    assert.match(rendered, /src="\/images\/blog\/sample-post\/local\.webp"/);
    assert.match(rendered, /src="https:\/\/example\.com\/remote\.webp"/);
    assert.match(rendered, /src="\/images\/static\.webp"/);

    await assert.rejects(
      () => renderMarkdownToHtml("![Bad](../other/images/leak.webp)", { blogSlug: "sample-post" }),
      ContentValidationError,
    );
  });

  it("runs unified syncAllAssets idempotently without touching files outside generated directories", async () => {
    const baseDir = await createTempDir();
    const blogsDir = path.join(baseDir, "content", "blogs");
    const galleryDir = path.join(baseDir, "content", "gallery");
    const publicImagesDir = path.join(baseDir, "public", "images");
    const blogOutputDir = path.join(publicImagesDir, "blog");
    const galleryOutputDir = path.join(publicImagesDir, "gallery");
    const staticAssetPath = path.join(publicImagesDir, "keep.webp");

    await fs.mkdir(path.join(blogsDir, "alpha", "images"), { recursive: true });
    await fs.mkdir(galleryDir, { recursive: true });
    await fs.mkdir(publicImagesDir, { recursive: true });
    await fs.writeFile(staticAssetPath, Buffer.from("static-asset"));
    await fs.writeFile(path.join(blogsDir, "alpha", "images", "pic.webp"), Buffer.from("blog-pic"));

    await sharp({
      create: { width: 16, height: 12, channels: 3, background: { r: 20, g: 40, b: 60 } },
    })
      .webp()
      .toFile(path.join(galleryDir, "shot.webp"));
    await fs.writeFile(
      path.join(galleryDir, "shot.md"),
      `---
title:
  en: "Shot"
alt:
  en: "Shot alt"
caption:
  en: "Shot caption"
category: "test"
takenAt: "2026-12-16"
featured: false
draft: false
---
`,
    );

    const first = await syncAllAssets({
      blogsDir,
      blogOutputDir,
      galleryDir,
      galleryOutputDir,
    });
    assert.equal(first.blog.synced.length, 1);
    assert.equal(first.gallery.synced.length, 1);
    assert.equal(first.blog.synced[0].publicPath, "/images/blog/alpha/pic.webp");
    assert.equal(first.gallery.synced[0].publicPath, "/images/gallery/shot.webp");

    const second = await syncAllAssets({
      blogsDir,
      blogOutputDir,
      galleryDir,
      galleryOutputDir,
    });
    assert.equal(second.blog.synced.length, 1);
    assert.equal(second.blog.removedPaths.length, 0);
    assert.equal(second.gallery.synced.length, 1);
    assert.deepEqual(await fs.readFile(staticAssetPath), Buffer.from("static-asset"));
  });
});
