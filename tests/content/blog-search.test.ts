import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BLOG_SEARCH_DEBOUNCE_MS,
  buildBlogSearchHref,
  createDebouncedSearchScheduler,
  shouldNavigateBlogSearch,
} from "../../src/lib/blog-search.ts";

describe("Blog debounced search helpers", () => {
  it("uses a 400ms debounce interval and runs search automatically after typing stops", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const calls: string[] = [];
    const scheduler = createDebouncedSearchScheduler({
      onSearch: (query) => calls.push(query),
    });

    assert.equal(BLOG_SEARCH_DEBOUNCE_MS, 400);

    scheduler.schedule("nix");
    t.mock.timers.tick(399);
    assert.deepEqual(calls, []);

    t.mock.timers.tick(1);
    assert.deepEqual(calls, ["nix"]);
  });

  it("cancels previous debounce when the user types again so stale queries never fire", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const calls: string[] = [];
    const scheduler = createDebouncedSearchScheduler({
      onSearch: (query) => calls.push(query),
    });

    scheduler.schedule("n");
    t.mock.timers.tick(250);
    scheduler.schedule("ni");
    t.mock.timers.tick(250);
    scheduler.schedule("nix");
    t.mock.timers.tick(399);
    assert.deepEqual(calls, []);

    t.mock.timers.tick(1);
    assert.deepEqual(calls, ["nix"]);
  });

  it("flushes immediately on Enter and cancels pending debounce", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const calls: string[] = [];
    const scheduler = createDebouncedSearchScheduler({
      onSearch: (query) => calls.push(query),
    });

    scheduler.schedule("nix");
    t.mock.timers.tick(150);
    scheduler.flush("nixos");
    assert.deepEqual(calls, ["nixos"]);

    t.mock.timers.tick(500);
    assert.deepEqual(calls, ["nixos"]);
  });

  it("resets pagination to page 1, preserves active tag, and removes empty query", () => {
    // Always targets page 1 (never /blog/page/N)
    assert.equal(buildBlogSearchHref("en", undefined, "nixos"), "/en/blog?q=nixos");
    assert.equal(buildBlogSearchHref("id", "Nix", "  install  "), "/id/blog?tag=Nix&q=install");

    // Clearing search removes q while preserving active tag
    assert.equal(buildBlogSearchHref("en", "Nix", ""), "/en/blog?tag=Nix");
    assert.equal(buildBlogSearchHref("en", "Nix", "   "), "/en/blog?tag=Nix");

    // Clearing search with no active tag returns clean listing URL
    assert.equal(buildBlogSearchHref("en", undefined, ""), "/en/blog");
  });

  it("avoids unnecessary navigation when target matches current URL, but navigates to reset pagination", () => {
    const sameParams = new URLSearchParams("tag=Nix&q=install");
    const targetSame = buildBlogSearchHref("en", "Nix", "  install  ");
    assert.equal(shouldNavigateBlogSearch(targetSame, "/en/blog", sameParams), false);

    // Same query on page 2 MUST navigate back to page 1
    assert.equal(shouldNavigateBlogSearch(targetSame, "/en/blog/page/2", sameParams), true);

    // Different query MUST navigate
    const targetDifferent = buildBlogSearchHref("en", "Nix", "flakes");
    assert.equal(shouldNavigateBlogSearch(targetDifferent, "/en/blog", sameParams), true);

    // Clearing query MUST navigate to remove q while keeping tag
    const targetCleared = buildBlogSearchHref("en", "Nix", "");
    assert.equal(targetCleared, "/en/blog?tag=Nix");
    assert.equal(shouldNavigateBlogSearch(targetCleared, "/en/blog", sameParams), true);
  });
});
