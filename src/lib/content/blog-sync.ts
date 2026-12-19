import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

import { ContentValidationError } from "./errors.ts";
import { formatZodIssues, slugSchema } from "./schemas.ts";

export type SyncedBlogAsset = {
  slug: string;
  relativePath: string;
  publicPath: string;
  outputPath: string;
};

export type BlogImageSyncResult = {
  synced: readonly SyncedBlogAsset[];
  removedPaths: readonly string[];
};

function isInsideDirectory(candidatePath: string, parentDir: string): boolean {
  const relative = path.relative(parentDir, candidatePath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

async function resolveSafePath(targetPath: string, rootRealPath: string): Promise<string> {
  let realPath: string;
  try {
    realPath = await fs.realpath(targetPath);
  } catch (error) {
    throw new ContentValidationError(targetPath, [
      `Unable to resolve asset path: ${error instanceof Error ? error.message : String(error)}`,
    ]);
  }

  if (!isInsideDirectory(realPath, rootRealPath)) {
    throw new ContentValidationError(targetPath, [
      "Refusing to follow symlink or path outside the source directory",
    ]);
  }

  return realPath;
}

async function collectImageFiles(
  dir: string,
  imagesRootRealPath: string,
  baseDir: string,
): Promise<{ sourcePath: string; relativePath: string }[]> {
  const entries = (await fs.readdir(dir)).sort();
  const files: { sourcePath: string; relativePath: string }[] = [];

  for (const entry of entries) {
    if (entry.startsWith(".")) {
      continue;
    }

    const fullPath = path.join(dir, entry);
    const lstat = await fs.lstat(fullPath);

    if (lstat.isSymbolicLink()) {
      const targetRealPath = await resolveSafePath(fullPath, imagesRootRealPath);
      const targetStat = await fs.stat(targetRealPath);
      if (targetStat.isDirectory()) {
        throw new ContentValidationError(fullPath, [
          "Symlinked directories inside blog images are not supported",
        ]);
      }
      if (!targetStat.isFile()) {
        continue;
      }
      files.push({
        sourcePath: targetRealPath,
        relativePath: path.relative(baseDir, fullPath),
      });
      continue;
    }

    if (lstat.isDirectory()) {
      const nested = await collectImageFiles(fullPath, imagesRootRealPath, baseDir);
      files.push(...nested);
      continue;
    }

    if (lstat.isFile()) {
      files.push({
        sourcePath: fullPath,
        relativePath: path.relative(baseDir, fullPath),
      });
    }
  }

  return files;
}

async function cleanupStaleEntries(
  currentDir: string,
  outputRoot: string,
  expectedFiles: ReadonlySet<string>,
  removedPaths: string[],
): Promise<boolean> {
  const entries = (await fs.readdir(currentDir)).sort();
  let hasRemainingEntries = false;

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry);
    const relativePath = path.relative(outputRoot, fullPath);
    const lstat = await fs.lstat(fullPath);

    if (lstat.isDirectory() && !lstat.isSymbolicLink()) {
      const dirHasEntries = await cleanupStaleEntries(
        fullPath,
        outputRoot,
        expectedFiles,
        removedPaths,
      );
      if (!dirHasEntries) {
        await fs.rm(fullPath, { recursive: true, force: true });
        removedPaths.push(relativePath);
      } else {
        hasRemainingEntries = true;
      }
      continue;
    }

    if (!expectedFiles.has(relativePath)) {
      await fs.rm(fullPath, { force: true });
      removedPaths.push(relativePath);
      continue;
    }

    hasRemainingEntries = true;
  }

  return hasRemainingEntries;
}

export async function syncBlogImages(options?: {
  blogsDir?: string;
  outputDir?: string;
}): Promise<BlogImageSyncResult> {
  const blogsDir = path.resolve(options?.blogsDir ?? path.join(process.cwd(), "content", "blogs"));
  const outputDir = path.resolve(
    options?.outputDir ?? path.join(process.cwd(), "public", "images", "blog"),
  );

  await fs.mkdir(outputDir, { recursive: true });

  let blogEntries: string[];
  try {
    blogEntries = (await fs.readdir(blogsDir)).sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const removedPaths: string[] = [];
      await cleanupStaleEntries(outputDir, outputDir, new Set(), removedPaths);
      return { synced: [], removedPaths };
    }
    throw error;
  }

  const blogsDirRealPath = await fs.realpath(blogsDir);
  const synced: SyncedBlogAsset[] = [];
  const expectedFiles = new Set<string>();

  for (const entry of blogEntries) {
    if (entry.startsWith(".")) {
      continue;
    }

    const articleDir = path.join(blogsDir, entry);
    const articleLstat = await fs.lstat(articleDir);

    if (articleLstat.isSymbolicLink()) {
      await resolveSafePath(articleDir, blogsDirRealPath);
    }

    const articleStat = await fs.stat(articleDir);
    if (!articleStat.isDirectory()) {
      continue;
    }

    const slugResult = slugSchema.safeParse(entry);
    if (!slugResult.success) {
      throw new ContentValidationError(articleDir, formatZodIssues(slugResult.error));
    }

    const imagesDir = path.join(articleDir, "images");
    let imagesLstat: Awaited<ReturnType<typeof fs.lstat>>;
    try {
      imagesLstat = await fs.lstat(imagesDir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        continue;
      }
      throw error;
    }

    const imagesRootRealPath = await resolveSafePath(imagesDir, blogsDirRealPath);
    if (!imagesLstat.isDirectory() && !imagesLstat.isSymbolicLink()) {
      throw new ContentValidationError(imagesDir, ["Blog images entry must be a directory"]);
    }
    const imagesStat = await fs.stat(imagesRootRealPath);
    if (!imagesStat.isDirectory()) {
      throw new ContentValidationError(imagesDir, ["Blog images entry must be a directory"]);
    }

    const files = await collectImageFiles(
      imagesRootRealPath,
      imagesRootRealPath,
      imagesRootRealPath,
    );
    const slugOutputDir = path.resolve(outputDir, entry);
    if (!isInsideDirectory(slugOutputDir, outputDir)) {
      throw new ContentValidationError(articleDir, [
        `Unsafe output directory computed for blog slug "${entry}"`,
      ]);
    }

    for (const file of files) {
      const outputPath = path.resolve(slugOutputDir, file.relativePath);
      if (!isInsideDirectory(outputPath, slugOutputDir)) {
        throw new ContentValidationError(file.sourcePath, [
          `Unsafe output path computed for blog image "${file.relativePath}"`,
        ]);
      }

      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.copyFile(file.sourcePath, outputPath);

      const expectedRelative = path.relative(outputDir, outputPath);
      expectedFiles.add(expectedRelative);

      const posixRelative = file.relativePath.split(path.sep).join("/");
      synced.push({
        slug: entry,
        relativePath: posixRelative,
        publicPath: `/images/blog/${entry}/${posixRelative}`,
        outputPath,
      });
    }
  }

  const removedPaths: string[] = [];
  await cleanupStaleEntries(outputDir, outputDir, expectedFiles, removedPaths);

  return { synced, removedPaths };
}
