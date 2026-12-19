import "server-only";

import { type BlogImageSyncResult, syncBlogImages } from "./blog-sync.ts";
import { type GallerySyncResult, syncGalleryImages } from "./gallery-sync.ts";

export type AssetSyncResult = {
  blog: BlogImageSyncResult;
  gallery: GallerySyncResult;
};

export async function syncAllAssets(options?: {
  blogsDir?: string;
  blogOutputDir?: string;
  galleryDir?: string;
  galleryOutputDir?: string;
}): Promise<AssetSyncResult> {
  const blog = await syncBlogImages({
    blogsDir: options?.blogsDir,
    outputDir: options?.blogOutputDir,
  });

  const gallery = await syncGalleryImages({
    galleryDir: options?.galleryDir,
    outputDir: options?.galleryOutputDir,
  });

  return { blog, gallery };
}
