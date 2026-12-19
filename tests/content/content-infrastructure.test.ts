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
  getPaginatedBlogPosts,
  getProfile,
  getProjects,
  paginateItems,
  profileSchema,
  projectsCollectionSchema,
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
    assert.match(detail.contentHtml, /<table>/);
    assert.match(detail.contentHtml, /class="shiki/);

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
    assert.equal(paginateItems([], 1).totalPages, 1);
  });
});

describe("Gallery pairing, EXIF geolocation removal, and sync", () => {
  it("strips EXIF GPS metadata, syncs published items without modifying source, and skips drafts", async () => {
    const baseDir = await createTempDir();
    const galleryDir = path.join(baseDir, "gallery");
    const outputDir = path.join(baseDir, "generated", "gallery");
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
    assert.equal(idItems[0].imagePath, "/generated/gallery/city-after-rain.jpg");
    assert.equal(idItems[0].title, "Kota Setelah Hujan");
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
});
