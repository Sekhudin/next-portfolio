# Architecture

## Architectural goals

The application is a filesystem-driven Next.js App Router site. The architecture
favors a small number of explicit boundaries over a framework-heavy abstraction
layer.

```text
content/       Source of truth for authored Markdown, JSON, blog images, and gallery media
src/app/       App Router routes, layouts, metadata, and global CSS
src/components Reusable presentation and interaction components
src/lib/       Content loaders, validators, locale helpers, and shared utilities
messages/      Locale dictionaries for UI text
public/        Static assets plus generated outputs under public/images/{blog,gallery}/
.agents/       Canonical OpenCode agents and skills
.opencode/     Project OpenCode configuration and agent discovery symlink
```

## Rendering model

Routes and content listings are Server Components by default. Static generation
is preferred for filesystem content. A Client Component is justified only when it
needs browser state or event handlers, such as the theme switcher, mobile
navigation, language switcher, or expandable project descriptions.

Data loading must remain deterministic and side-effect free during builds. Route
generation, draft filtering, localization, sorting, and pagination belong in
content-focused modules rather than page components.

## Theme Architecture

The application uses `next-themes` for theme management and persistence.

- **Theme library:** `next-themes`.
- **Switching strategy:** `attribute="class"`.
- **Default theme:** Light.
- **System detection:** Disabled using `enableSystem={false}`.
- **Persistence:** Uses the built-in `next-themes` mechanism.
- **Theme styling:** Semantic CSS variables in `src/app/globals.css`.

### Component boundaries

- `ThemeProvider` is a dedicated Client Component.
- Root Layout remains a Server Component.
- Theme toggle is a separate Client Component.

### Rendering requirements

- Avoid hydration mismatches.
- Prevent unwanted theme flashes during initial rendering.

## Error Handling Architecture

- Use the official Next.js App Router error handling mechanisms.
- Keep error UIs safe, semantic, and consistent with the design system.
- Never expose stack traces, internal error messages, request details, or implementation information to visitors.

### `not-found.tsx`

- Own the 404 UI for the relevant App Router segment.
- Handle routes or data lookups that explicitly represent missing resources.
- Preserve HTTP status `404` for genuine not-found conditions.
- Provide a homepage link for recovery.
- Never turn a genuine not-found condition into a successful HTTP `200` response.

### `error.tsx`

- Serve as the route-level error boundary for unexpected rendering or server errors within its segment.
- Remain a Client Component because Next.js provides the `error` and `reset` boundary APIs.
- Display safe, generic user-facing error copy.
- Use `reset()` to retry rendering the failed segment.
- Never display internal details from the supplied error object.

### `global-error.tsx`

- Serve as the root-level error boundary for failures involving the root layout.
- Use the same visual composition and safe Server Error content as the route-level error UI.
- Provide an appropriate recovery action.
- Include its own `<html>` and `<body>` elements because the root layout may be unavailable.
- Follow Next.js restrictions for global error boundaries.
- Remain renderable even when the root layout fails.

### Error Page Layout Contract

**General Layout**

- Use a centered, compact content group.
- Position the group slightly above the viewport midpoint.
- Keep spacing between components compact while preserving comfortable whitespace.
- Do not display the global navigation on error pages unless a future architectural need requires it.

**Error Code Group**

- Use a single horizontal layout.
- Place the Lucide icon in the left column.
- Place a vertical divider between the icon and error code.
- Place the error number above the error name in the right column.
- Keep the icon, divider, and error code group vertically aligned.
- Keep the distance between the icon and divider compact.
- Center the entire group horizontally.
- Keep the error name on a single line.

**Typography and Colors**

- Use a restrained scale of approximately 1.5 times the base title font size for the icon, error number, and error name.
- Keep the error number and error name at the same font size and weight.
- Use semantic design tokens for all text colors.
- Use muted foreground for descriptions.
- Never use hard-coded black for primary error typography.

**Visual and Responsive Behavior**

- Keep the background clean and minimal.
- Avoid decorative gradients, ornaments, and additional shapes.
- Support both Light and Dark Themes.
- Maintain proportional sizing and readability across mobile and desktop.

**Architecture Constraints**

- Treat error boundaries as recovery boundaries, not replacements for validation or explicit not-found handling.
- Preserve Server Components by default.
- Limit Client Components to interactive recovery behavior required by Next.js.
- Structure error page text so it can be moved into locale dictionaries during internationalization.

## Routing and locale boundary

`next-intl` provides locale-aware routing with an always-present `en` or `id`
prefix (`localePrefix: "always"`), with `en` as the default locale and
`localeDetection: false` so `/` deterministically redirects to `/en`.
Centralized routing, navigation helpers, and request message loading live in
`src/i18n/routing.ts`, `src/i18n/navigation.ts`, and `src/i18n/request.ts`, with
`src/proxy.ts` handling Next.js 16 proxy/middleware locale negotiation. UI
dictionaries are stored with identical key structures in `messages/en.json` and
`messages/id.json` without silent cross-locale fallback.

Every primary page has both locale routes. Blog articles and gallery items
may have optional translations, and `LocaleAvailabilityProvider` allows routes
to declare available locales so the language switcher exposes only locales
available for the current page or content item while preserving the pathname.
Pages or translations that do not exist in the target locale resolve to HTTP
`404` via `src/app/[locale]/not-found.tsx` rather than redirecting to the
homepage. Page components receive the locale from the route and do not infer it
from browser state.

Canonical URLs and `hreflang` metadata are generated for translated routes. A
missing translation is represented explicitly and is never silently replaced by
another locale's authored content.

## CV download route

The CV download is served by a dedicated Route Handler at
`src/app/api/cv/route.ts` instead of a page or a redirect to the static asset. It
lives outside the `[locale]` segment because `/api` is excluded from the
next-intl proxy matcher, so `/api/cv` is never rewritten to a localized path.
Route Handlers do not participate in layouts or client-side navigation, so the
Home CTA uses a plain anchor instead of the locale-aware `Link`.

The handler reads `public/cv.pdf` on the server with `node:fs/promises`, keeping
that file as the single source asset, and returns it with
`Content-Type: application/pdf`, `Content-Length`, and
`Content-Disposition: attachment; filename="<name>.pdf"`. The file is read per
request, so the response is not cached and the filename always reflects the
current configuration.

The download basename comes from the server-only `CV_DOWNLOAD_NAME` environment
variable. The handler trims the value, strips any trailing `.pdf` suffix so the
extension cannot be duplicated, transliterates to ASCII, replaces every
character outside `[A-Za-z0-9._-]` with `-` (removing path separators, control
characters, quotes, and other header-unsafe characters), collapses repeated
separators, trims leading and trailing dots and dashes, and limits the length
before appending `.pdf`. When the variable is missing or sanitizes to an empty
string, the handler falls back to `Sekhudin-CV.pdf`. Because the variable has no
`NEXT_PUBLIC_` prefix and is read only inside the Route Handler, its value never
reaches the browser.

Missing or unreadable source files produce a generic error response without
filesystem paths, stack traces, or internal details. The static `/cv.pdf` asset
remains publicly reachable at its original URL; the Home CTA deliberately uses
the Route Handler so the configured download filename applies.

## Content pipeline

The content pipeline has four stages:

1. Discover files below `content/`.
2. Parse and validate frontmatter or JSON with typed schemas.
3. Normalize stable IDs, locale, slugs, dates, tags, and asset paths.
4. Expose immutable collections to Server Components and static route generation.

Every localized JSON collection uses a stable ID shared by its `en` and `id`
records. A missing localized record is explicit and does not fall back to another
locale's authored content. The profile collection (`content/profile/{en,id}.json`)
stores personal identity fields, structured `interests` (`id`, `title`,
`description`), and grouped `skills` whose items are structured objects (`id`,
`name`, localized `subtitle` of at most 6 words, and `url` validated as
`http`/`https` official homepage links). Strict schema validation rejects
unknown fields (including legacy `personalQuote`, `education`, and
`certifications`) and duplicate IDs across interests, skill groups, and skill
items.

Project records (`content/projects/{en,id}.json`) validate optional independent
`repositoryUrl` and `webUrl` fields as `http`/`https` URLs and an optional
non-empty `license` string so license metadata is never assumed globally.
Filtering by `featured` lives in `getProjects(locale, { featured })` inside
`src/lib/content/loaders.ts`: omitted returns all projects in authored order,
`true` returns all featured projects (used by Home, which hides the section when
empty), and `false` returns non-featured projects.

Blog loaders scan one folder per slug and parse optional `en.md` and `id.md` files.
The folder slug is the stable article identity across locales. They parse YAML
frontmatter and GFM Markdown with Shiki dual-theme syntax highlighting
(`github-light` / `github-dark` via CSS variables styled under `.blog-prose` in
`src/app/globals.css`), then validate the exact Blog frontmatter structure
defined in `PROJECT_SPECIFICATION.md`: required title, description, published
date, tags, featured, and draft fields, with optional `updatedAt`. Raw HTML is
disabled in `remark-rehype`, and a small internal rehype transform in
`src/lib/content/markdown.ts` strips unsafe URL schemes (`javascript:`,
`vbscript:`, `data:`), drops inline event handlers and embedded executable tags,
wraps `<table>` elements in `.blog-table-wrap` for mobile horizontal scrolling,
resolves relative article image paths (`./images/...`) to `/images/blog/<slug>/...`
while leaving external and root-relative URLs unchanged and rejecting path
traversal, and shifts heading levels down by one when an article body contains an
`h1`. Loaders filter drafts, normalize tags and dates, sort by publication date
descending, expose tags via `getBlogTags`, and paginate with `BLOG_PAGE_SIZE`
(`8`), `paginateItems`, and `getBlogPageHref`.

Blog routes live under `src/app/[locale]/blog/`:

- `page.tsx` — listing page 1 reading optional `?tag` and `?q` `searchParams`,
  filtering server-side via `getPaginatedBlogPosts`, and rendering the shared
  Server Component `src/components/blog-list-view.tsx` (with the minimal Client
  Component `src/components/blog-search-input.tsx` solely for title search URL
  navigation).
- `page/[number]/page.tsx` — paginated pages `>= 2` with strict integer
  validation, optional `?tag` and `?q` filtering preserved across pagination
  links via `getBlogPageHref`, HTTP `404` for out-of-range or invalid page
  numbers, and `LocaleAvailability` derived from locales that actually have that
  page number.
- `[slug]/page.tsx` — article detail page using `getBlogPostBySlug`, calling
  `notFound()` for missing or draft articles, linking each tag back to
  `/{locale}/blog?tag=...`, and passing `availableLocales` to
  `LocaleAvailability` and `generateMetadata`.

Gallery loaders pair each Markdown metadata file with an image sharing its
identical basename in the same folder and fail validation for missing or duplicate
pairs. A valid pair is:

```text
content/gallery/
├── city-after-rain.md
└── city-after-rain.webp
```

They validate the exact Gallery frontmatter structure defined in
`PROJECT_SPECIFICATION.md`: localized title, alt text, and caption with at least
one supported locale, plus category, photography date, featured, and draft
metadata. Only `en` and `id` keys are allowed. The locale key sets in `title`,
`alt`, and `caption` must be identical; every available locale must provide all
three non-empty string values. Partial or inconsistent locale metadata is invalid,
and there is no automatic locale fallback. WebP is preferred, JPEG/JPG is
supported, and gallery rendering uses `next/image`. Images are processed by
`src/lib/content/gallery-sync.ts` using Sharp (applying EXIF orientation and
removing EXIF geolocation metadata) and written to `public/images/gallery/`,
which is generated and not committed.

### Unified asset synchronization pipeline

`content/` is the single source of truth for both authored content and media:

- **Blog media:** `content/blogs/<slug>/images/` → copied verbatim by
  `src/lib/content/blog-sync.ts` to `public/images/blog/<slug>/`. Articles
  without an `images/` directory remain valid, symlinks escaping the source
  directory are rejected, and stale generated files/directories are removed.
- **Gallery media:** `content/gallery/<slug>.{webp,jpg,jpeg}` → paired with
  `<slug>.md`, rotated and re-encoded with Sharp (stripping EXIF metadata), and
  written by `src/lib/content/gallery-sync.ts` to `public/images/gallery/`.
- **Unified command:** `npm run content:sync-assets` executes
  `scripts/sync-assets.ts` (`src/lib/content/asset-sync.ts`) to run both
  pipelines and clean up stale outputs.
- **Lifecycle automation:** `predev` and `prebuild` in `package.json` run
  `npm run content:sync-assets` automatically before Next.js development and
  production builds (including Vercel deployments).
- **Git tracking:** `.gitignore` ignores only `/public/images/blog/` and
  `/public/images/gallery/`, so manual static assets elsewhere under `public/`
  remain tracked.

Gallery routes live under `src/app/[locale]/gallery/`:

- `page.tsx` — responsive Server Component listing using `getAllGalleryItems`,
  preserving natural aspect ratios and rendering a bilingual empty state when
  empty.
- `[slug]/page.tsx` — photo detail Server Component using `getGalleryItemBySlug`,
  calling `notFound()` when missing, draft, or untranslated, and exposing
  `availableLocales` via `LocaleAvailability` and `generateMetadata`.

The Contact page (`src/app/[locale]/contact/page.tsx`) is a Server Component
that retrieves email, social links, and location directly from `getProfile` with
no contact form, database, or custom backend API.

Both blog and gallery schemas reject unknown frontmatter fields. All dates must
be ISO `YYYY-MM-DD`, boolean values must be explicit booleans, and missing
required fields or incorrect types fail validation.

## UI boundaries

- `src/app`: route composition and page-level metadata.
- `src/components`: reusable UI that has a clear reuse case.
- `src/lib/content`: loaders, schemas, and normalization.
- `src/lib/i18n`: locale and dictionary helpers.
- `src/app/globals.css`: source of truth for visual tokens.

The fixed navigation is part of the root layout. It must reserve content space,
remain usable on mobile, and expose active route state accessibly.

Routes and content listings remain Server Components by default. A Client
Component is limited to the smallest component that needs browser state or event
handlers, such as a theme switcher, mobile navigation control, gallery filter, or
lightbox. A page should remain a Server Component when only one nested region is
interactive.

The visual shell follows the design references: a centered desktop container,
generous whitespace, a fixed translucent pill navigation with avatar and controls,
strong sans-serif headings, muted body text, subtle indigo active states, minimal
borders, and restrained shadows. The screenshots establish desktop light-theme
behavior only; responsive mobile composition and dark-theme behavior must be
implemented from the product requirements without claiming they are visible in
the references.

## SEO, accessibility, and performance

Each localized route owns its metadata and generates canonical and `hreflang`
links. Public article and gallery routes are statically generated where possible.
Filesystem loaders are deterministic, and draft content never reaches public
route generation. Images use Next.js image optimization and generated gallery
assets rather than unbounded original files.

Semantic landmarks, heading order, labels, keyboard navigation, visible focus,
contrast in both themes, reduced motion, and accessible lightbox behavior are
quality requirements for every interactive surface.

## Validation and quality gates

The repository uses Biome for formatting and linting, TypeScript for type
checking, and Next.js production builds as the minimum CI gate. Content validation
is required once the loader milestone exists. Accessibility review covers keyboard
navigation, focus states, labels, contrast, reduced motion, and semantic headings.

## Non-goals

There is no database, ORM, authentication, CMS, custom backend API, or admin
dashboard. Do not add infrastructure to solve problems that can be handled by
filesystem content and build-time/server-side processing.

## Milestones

1. Project Foundation.
2. AI Engineering Setup.
3. Design System & Global Shell.
4. Error Pages & Error Handling.
5. Internationalization.
6. Content Infrastructure.
7. Website Pages.
8. QA.
9. Deployment.
