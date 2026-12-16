---
name: tailwind-v4
description: Apply Tailwind CSS v4 utilities while preserving centralized project tokens.
---

## Instructions

- Use the existing Tailwind v4 PostCSS integration; do not add a v3 config pattern.
- Define shared colors, type, spacing, radius, shadow, and motion in
  `src/app/globals.css` using CSS variables and `@theme`.
- Prefer semantic utilities such as `bg-background` and `text-foreground` over
  raw colors in components.
- Keep responsive variants deliberate and verify narrow layouts.
- Avoid arbitrary values when a token or reusable utility is appropriate.
- Keep class lists readable and let Biome organize imports and formatting.
