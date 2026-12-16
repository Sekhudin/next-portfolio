---
name: markdown-frontmatter
description: Parse and validate Markdown articles and YAML frontmatter safely.
---

## Instructions

- Use Markdown, not MDX, for blog articles.
- Parse YAML frontmatter with a maintained parser and validate the resulting data
  against a typed schema.
- Require title, description, publication date, tags, featured, and draft metadata
  according to the project content contract.
- Keep one folder per article slug and optional locale files within that folder.
- Never render draft content in public collections or static routes.
- Preserve Markdown body content separately from normalized metadata and test bad
  frontmatter, missing translations, and duplicate slugs.
