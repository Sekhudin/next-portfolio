---
name: content-management
description: Design validated filesystem content collections for the portfolio.
---

## Instructions

- Keep authored data under root `content/`, never mixed into route components.
- Use stable IDs and typed schemas for every translated collection.
- Scan files deterministically, validate metadata, filter drafts, and sort dates in
  loaders rather than in presentation components.
- Treat malformed frontmatter, duplicate IDs, invalid dates, and missing assets as
  actionable validation errors.
- Keep loaders side-effect free and safe for build-time/static generation.
- Do not introduce a CMS, database, ORM, or API for filesystem content.
