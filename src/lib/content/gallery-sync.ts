import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

import { ContentValidationError } from "./errors.ts";
import { parseMarkdownDocument } from "./markdown.ts";
import {
  formatZodIssues,
  type GalleryFrontmatter,
  galleryFrontmatterSchema,
  slugSchema,
} from "./schemas.ts";

const SUPPORTED_IMAGE_EXTENSIONS = new Set([".webp", ".jpg", ".jpeg"]);

export type GalleryPair = {
  slug: string;
  markdownPath: string;
  imagePath: string;
  imageFileName: string;
  imageExtension: ".webp" | ".jpg" | ".jpeg";
  frontmatter: GalleryFrontmatter;
};

export type SyncedGalleryAsset = {
  slug: string;
  publicPath: string;
  outputPath: string;
  width: number;
  height: number;
};

export type GallerySyncResult = {
  synced: readonly SyncedGalleryAsset[];
  skippedDrafts: readonly string[];
};

export async function discoverGalleryPairs(galleryDir: string): Promise<GalleryPair[]> {
  let entries: string[];
  try {
    entries = (await fs.readdir(galleryDir)).sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const markdownBySlug = new Map<string, string>();
  const imagesBySlug = new Map<
    string,
    { fileName: string; fullPath: string; ext: ".webp" | ".jpg" | ".jpeg" }[]
  >();

  for (const entry of entries) {
    if (entry.startsWith(".")) {
      continue;
    }

    const fullPath = path.join(galleryDir, entry);
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) {
      continue;
    }

    const parsedPath = path.parse(entry);
    const ext = parsedPath.ext.toLowerCase();
    const slug = parsedPath.name;

    const slugResult = slugSchema.safeParse(slug);
    if (!slugResult.success) {
      throw new ContentValidationError(fullPath, formatZodIssues(slugResult.error));
    }

    if (ext === ".md") {
      markdownBySlug.set(slug, fullPath);
      continue;
    }

    if (SUPPORTED_IMAGE_EXTENSIONS.has(ext)) {
      const list = imagesBySlug.get(slug) ?? [];
      list.push({
        fileName: entry,
        fullPath,
        ext: ext as ".webp" | ".jpg" | ".jpeg",
      });
      imagesBySlug.set(slug, list);
      continue;
    }

    throw new ContentValidationError(fullPath, [
      `Unsupported gallery file extension "${ext}". Expected .md, .webp, .jpg, or .jpeg`,
    ]);
  }

  const allSlugs = new Set([...markdownBySlug.keys(), ...imagesBySlug.keys()]);
  const sortedSlugs = [...allSlugs].sort();
  const pairs: GalleryPair[] = [];

  for (const slug of sortedSlugs) {
    const markdownPath = markdownBySlug.get(slug);
    const images = imagesBySlug.get(slug) ?? [];

    if (!markdownPath) {
      throw new ContentValidationError(images[0].fullPath, [
        `Missing gallery metadata file "${slug}.md" for image "${images[0].fileName}"`,
      ]);
    }

    if (images.length === 0) {
      throw new ContentValidationError(markdownPath, [
        `Missing gallery image file (.webp, .jpg, or .jpeg) for "${slug}.md"`,
      ]);
    }

    if (images.length > 1) {
      throw new ContentValidationError(markdownPath, [
        `Duplicate gallery image files for "${slug}": ${images.map((img) => img.fileName).join(", ")}`,
      ]);
    }

    const rawMarkdown = await fs.readFile(markdownPath, "utf8");
    const parsedDoc = parseMarkdownDocument(rawMarkdown, markdownPath);
    const validated = galleryFrontmatterSchema.safeParse(parsedDoc.data);
    if (!validated.success) {
      throw new ContentValidationError(markdownPath, formatZodIssues(validated.error));
    }

    const image = images[0];
    pairs.push({
      slug,
      markdownPath,
      imagePath: image.fullPath,
      imageFileName: image.fileName,
      imageExtension: image.ext,
      frontmatter: validated.data,
    });
  }

  return pairs;
}

export async function syncGalleryImages(options?: {
  galleryDir?: string;
  outputDir?: string;
}): Promise<GallerySyncResult> {
  const galleryDir = options?.galleryDir ?? path.join(process.cwd(), "content", "gallery");
  const outputDir =
    options?.outputDir ?? path.join(process.cwd(), "public", "generated", "gallery");

  const pairs = await discoverGalleryPairs(galleryDir);
  await fs.mkdir(outputDir, { recursive: true });

  const synced: SyncedGalleryAsset[] = [];
  const skippedDrafts: string[] = [];
  const expectedOutputFiles = new Set<string>();

  for (const pair of pairs) {
    if (pair.frontmatter.draft) {
      skippedDrafts.push(pair.slug);
      continue;
    }

    const outputPath = path.join(outputDir, pair.imageFileName);
    expectedOutputFiles.add(pair.imageFileName);

    const pipeline = sharp(pair.imagePath).rotate();
    if (pair.imageExtension === ".webp") {
      await pipeline.webp({ quality: 85 }).toFile(outputPath);
    } else {
      await pipeline.jpeg({ quality: 85, mozjpeg: true }).toFile(outputPath);
    }

    const outputMeta = await sharp(outputPath).metadata();
    if (!outputMeta.width || !outputMeta.height) {
      throw new ContentValidationError(pair.imagePath, [
        "Unable to determine image dimensions after processing",
      ]);
    }

    synced.push({
      slug: pair.slug,
      publicPath: `/generated/gallery/${pair.imageFileName}`,
      outputPath,
      width: outputMeta.width,
      height: outputMeta.height,
    });
  }

  const existingOutputFiles = await fs.readdir(outputDir);
  for (const fileName of existingOutputFiles) {
    if (!expectedOutputFiles.has(fileName)) {
      await fs.rm(path.join(outputDir, fileName), { force: true });
    }
  }

  return { synced, skippedDrafts };
}
