---
name: testing
description: Verify Next Portfolio changes with focused static, type, build, and behavior checks.
---

## Instructions

- Inspect the diff before choosing tests; do not claim checks that were not run.
- Run `npm run lint`, `npm run format:check`, `npm run typecheck`, and `npm run build`
  for foundation or application changes.
- Add focused content validation tests for malformed frontmatter, missing assets,
  drafts, locale behavior, and pagination when those features exist.
- Test failure, loading, empty, and not-found states for routes that fetch or load data.
- Check responsive layout, keyboard access, light/dark themes, and reduced motion for
  UI changes.
- Run `git diff --check` and report environment-specific limitations explicitly.
