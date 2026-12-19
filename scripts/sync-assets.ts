import { syncAllAssets } from "../src/lib/content/asset-sync.ts";

async function main() {
  const result = await syncAllAssets();
  console.log(
    `Synced ${result.blog.synced.length} blog image(s) (removed ${result.blog.removedPaths.length} stale) and ${result.gallery.synced.length} gallery image(s) (skipped ${result.gallery.skippedDrafts.length} draft(s)).`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
