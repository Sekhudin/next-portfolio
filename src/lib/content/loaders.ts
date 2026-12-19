import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { z } from "zod";

import { ContentNotFoundError, ContentValidationError } from "./errors.ts";
import { discoverGalleryPairs } from "./gallery-sync.ts";
import { parseMarkdownDocument, renderMarkdownToHtml } from "./markdown.ts";
import { BLOG_PAGE_SIZE, type PaginatedResult, paginateItems } from "./pagination.ts";
import {
  type BlogFrontmatter,
  blogFrontmatterSchema,
  type ContentLocale,
  type ExperienceItem,
  experienceCollectionSchema,
  formatZodIssues,
  type Profile,
  type ProjectItem,
  profileSchema,
  projectsCollectionSchema,
  SUPPORTED_LOCALES,
  slugSchema,
} from "./schemas.ts";

export type LoaderOptions = {
  baseDir?: string;
  generatedGalleryDir?: string;
};

export type BlogPostSummary = Omit<BlogFrontmatter, "draft"> & {
  slug: string;
  locale: ContentLocale;
  availableLocales: readonly ContentLocale[];
};

export type BlogPostDetail = BlogPostSummary & {
  contentHtml: string;
};

export type GalleryItem = {
  slug: string;
  locale: ContentLocale;
  availableLocales: readonly ContentLocale[];
  title: string;
  alt: string;
  caption: string;
  category: string;
  takenAt?: string;
  featured: boolean;
  imagePath: string;
  width: number;
  height: number;
};

function resolveContentDir(options?: LoaderOptions): string {
  return options?.baseDir ?? path.join(process.cwd(), "content");
}

function resolveGeneratedGalleryDir(options?: LoaderOptions): string {
  return options?.generatedGalleryDir ?? path.join(process.cwd(), "public", "images", "gallery");
}

async function readValidatedJson<T>(
  collection: string,
  locale: ContentLocale,
  schema: z.ZodType<T>,
  options?: LoaderOptions,
): Promise<T> {
  const filePath = path.join(resolveContentDir(options), collection, `${locale}.json`);

  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new ContentNotFoundError(collection, `${locale}.json`, locale);
    }
    throw error;
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    throw new ContentValidationError(filePath, [message]);
  }

  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    throw new ContentValidationError(filePath, formatZodIssues(result.error));
  }

  return result.data;
}

export async function getProfile(locale: ContentLocale, options?: LoaderOptions): Promise<Profile> {
  return readValidatedJson("profile", locale, profileSchema, options);
}

export async function getExperience(
  locale: ContentLocale,
  options?: LoaderOptions,
): Promise<readonly ExperienceItem[]> {
  const collection = await readValidatedJson(
    "experience",
    locale,
    experienceCollectionSchema,
    options,
  );
  return collection.items;
}

export type GetProjectsOptions = LoaderOptions & {
  featured?: boolean;
};

export async function getProjects(
  locale: ContentLocale,
  options?: GetProjectsOptions,
): Promise<readonly ProjectItem[]> {
  const collection = await readValidatedJson("projects", locale, projectsCollectionSchema, options);
  if (options?.featured === undefined) {
    return collection.items;
  }
  return collection.items.filter((project) => project.featured === options.featured);
}

async function getAvailableBlogLocales(articleDir: string): Promise<ContentLocale[]> {
  const available: ContentLocale[] = [];
  for (const locale of SUPPORTED_LOCALES) {
    try {
      const stat = await fs.stat(path.join(articleDir, `${locale}.md`));
      if (stat.isFile()) {
        available.push(locale);
      }
    } catch {
      // Locale file does not exist; no fallback.
    }
  }
  return available;
}

async function readBlogDocument(
  locale: ContentLocale,
  articleDir: string,
): Promise<{ frontmatter: BlogFrontmatter; body: string } | null> {
  const filePath = path.join(articleDir, `${locale}.md`);
  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }

  const parsedDoc = parseMarkdownDocument(raw, filePath);
  const validated = blogFrontmatterSchema.safeParse(parsedDoc.data);
  if (!validated.success) {
    throw new ContentValidationError(filePath, formatZodIssues(validated.error));
  }

  if (parsedDoc.body.length === 0) {
    throw new ContentValidationError(filePath, ["Blog article body must not be empty"]);
  }

  return {
    frontmatter: validated.data,
    body: parsedDoc.body,
  };
}

export async function getAllBlogPosts(
  locale: ContentLocale,
  options?: LoaderOptions,
): Promise<readonly BlogPostSummary[]> {
  const blogsDir = path.join(resolveContentDir(options), "blogs");
  let entries: string[];
  try {
    entries = (await fs.readdir(blogsDir)).sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const posts: BlogPostSummary[] = [];

  for (const entry of entries) {
    if (entry.startsWith(".")) {
      continue;
    }

    const articleDir = path.join(blogsDir, entry);
    const stat = await fs.stat(articleDir);
    if (!stat.isDirectory()) {
      continue;
    }

    const slugResult = slugSchema.safeParse(entry);
    if (!slugResult.success) {
      throw new ContentValidationError(articleDir, formatZodIssues(slugResult.error));
    }

    const doc = await readBlogDocument(locale, articleDir);
    if (!doc || doc.frontmatter.draft) {
      continue;
    }

    const availableLocales = await getAvailableBlogLocales(articleDir);
    const { draft: _draft, ...summaryFields } = doc.frontmatter;

    posts.push({
      slug: entry,
      locale,
      availableLocales,
      ...summaryFields,
    });
  }

  posts.sort((a, b) => {
    const dateDiff = b.publishedAt.localeCompare(a.publishedAt);
    return dateDiff !== 0 ? dateDiff : a.slug.localeCompare(b.slug);
  });

  return posts;
}

export async function getPaginatedBlogPosts(
  locale: ContentLocale,
  params?: LoaderOptions & {
    page?: number;
    tag?: string;
    query?: string;
    featured?: boolean;
    pageSize?: number;
  },
): Promise<PaginatedResult<BlogPostSummary>> {
  const allPosts = await getAllBlogPosts(locale, params);
  const normalizedTag = params?.tag?.trim().toLowerCase();
  const normalizedQuery = params?.query?.trim().toLowerCase();

  const filtered = allPosts.filter((post) => {
    if (normalizedTag && !post.tags.some((tag) => tag.toLowerCase() === normalizedTag)) {
      return false;
    }
    if (normalizedQuery && !post.title.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    if (params?.featured !== undefined && post.featured !== params.featured) {
      return false;
    }
    return true;
  });

  return paginateItems(filtered, params?.page ?? 1, params?.pageSize ?? BLOG_PAGE_SIZE);
}

export async function getBlogPostBySlug(
  locale: ContentLocale,
  slug: string,
  options?: LoaderOptions,
): Promise<BlogPostDetail> {
  const slugResult = slugSchema.safeParse(slug);
  if (!slugResult.success) {
    throw new ContentNotFoundError("blogs", slug, locale);
  }

  const articleDir = path.join(resolveContentDir(options), "blogs", slug);
  const doc = await readBlogDocument(locale, articleDir);
  if (!doc || doc.frontmatter.draft) {
    throw new ContentNotFoundError("blogs", slug, locale);
  }

  const availableLocales = await getAvailableBlogLocales(articleDir);
  const { draft: _draft, ...summaryFields } = doc.frontmatter;
  const contentHtml = await renderMarkdownToHtml(doc.body, { blogSlug: slug });

  return {
    slug,
    locale,
    availableLocales,
    ...summaryFields,
    contentHtml,
  };
}

export async function getBlogTags(
  locale: ContentLocale,
  options?: LoaderOptions,
): Promise<readonly string[]> {
  const posts = await getAllBlogPosts(locale, options);
  const tags = new Set<string>();
  for (const post of posts) {
    for (const tag of post.tags) {
      tags.add(tag);
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

async function resolveGalleryImageDimensions(
  sourceImagePath: string,
  generatedImagePath: string,
): Promise<{ width: number; height: number }> {
  for (const candidate of [generatedImagePath, sourceImagePath]) {
    try {
      const metadata = await sharp(candidate).metadata();
      if (metadata.width && metadata.height) {
        return { width: metadata.width, height: metadata.height };
      }
    } catch {
      // Try next candidate
    }
  }

  throw new ContentValidationError(sourceImagePath, ["Unable to read gallery image dimensions"]);
}

export async function getAllGalleryItems(
  locale: ContentLocale,
  options?: LoaderOptions,
): Promise<readonly GalleryItem[]> {
  const galleryDir = path.join(resolveContentDir(options), "gallery");
  const generatedDir = resolveGeneratedGalleryDir(options);
  const pairs = await discoverGalleryPairs(galleryDir);

  const items: GalleryItem[] = [];

  for (const pair of pairs) {
    const { frontmatter } = pair;
    if (frontmatter.draft) {
      continue;
    }

    const availableLocales = SUPPORTED_LOCALES.filter(
      (loc) => frontmatter.title[loc] !== undefined,
    );
    const title = frontmatter.title[locale];
    const alt = frontmatter.alt[locale];
    const caption = frontmatter.caption[locale];

    if (!title || !alt || !caption) {
      continue;
    }

    const generatedImagePath = path.join(generatedDir, pair.imageFileName);
    const dimensions = await resolveGalleryImageDimensions(pair.imagePath, generatedImagePath);

    items.push({
      slug: pair.slug,
      locale,
      availableLocales,
      title,
      alt,
      caption,
      category: frontmatter.category,
      takenAt: frontmatter.takenAt,
      featured: frontmatter.featured,
      imagePath: `/images/gallery/${pair.imageFileName}`,
      width: dimensions.width,
      height: dimensions.height,
    });
  }

  items.sort((a, b) => {
    const dateDiff = (b.takenAt ?? "").localeCompare(a.takenAt ?? "");
    return dateDiff !== 0 ? dateDiff : a.slug.localeCompare(b.slug);
  });

  return items;
}

export async function getGalleryItemBySlug(
  locale: ContentLocale,
  slug: string,
  options?: LoaderOptions,
): Promise<GalleryItem> {
  const items = await getAllGalleryItems(locale, options);
  const match = items.find((item) => item.slug === slug);
  if (!match) {
    throw new ContentNotFoundError("gallery", slug, locale);
  }
  return match;
}
