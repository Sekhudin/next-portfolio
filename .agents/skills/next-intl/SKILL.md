---
name: next-intl
description: Implement locale routing and translations with next-intl and explicit fallbacks.
---

## Instructions

- Use `en` as the default locale and support `id`; keep locale prefixes always on.
- Follow the installed next-intl integration guide for the selected Next.js version.
- Keep UI dictionaries separate from authored blog, profile, and gallery content.
- Preserve the current route when switching locale if a translation exists.
- Never silently display another locale's authored content when a translation is
  missing; represent the missing state explicitly.
- Generate canonical and `hreflang` metadata for localized routes.
- Test direct navigation, refresh, links, language switching, and missing translations.
