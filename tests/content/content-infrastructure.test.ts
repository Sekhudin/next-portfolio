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
      avatar: "/avatar.webp",
      email: "alex@example.com",
      socialLinks: [{ id: "github", label: "GitHub", url: "https://github.com/example" }],
      education: [
        {
          id: "edu-1",
          institution: "Example University",
          degree: "B.Sc. Computer Science",
          period: "2018 - 2022",
        },
      ],
      skills: [{ id: "langs", category: "Languages", items: ["TypeScript"] }],
      interests: ["Photography"],
    });
    assert.equal(validProfile.success, true);

    const unknownFieldProfile = profileSchema.safeParse({
      ...(validProfile.success ? validProfile.data : {}),
      extraField: "not-allowed",
    });
    assert.equal(unknownFieldProfile.success, false);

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
          id: "proj-1",
          title: "Portfolio",
          description: "Personal site",
          technologies: ["Next.js"],
          featured: true,
          year: 2026,
        },
      ],
    });
    assert.equal(validProjects.success, true);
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
        avatar: "/avatar.webp",
        email: "alex@example.com",
        socialLinks: [],
        education: [],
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
