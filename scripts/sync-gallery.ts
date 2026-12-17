import { syncGalleryImages } from "../src/lib/content/gallery-sync.ts";

async function main() {
  const result = await syncGalleryImages();
  console.log(
    `Synced ${result.synced.length} gallery image(s); skipped ${result.skippedDrafts.length} draft(s).`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
