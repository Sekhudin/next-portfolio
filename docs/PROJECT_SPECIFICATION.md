# Next Portfolio Project Specification

## Purpose

Next Portfolio is a personal website for a professional profile, technical blog,
project showcase, and photography gallery. It is a personal editorial website,
not an admin dashboard or a database-backed CV application.

## Product scope

The site will support English (`en`) as the default locale and Indonesian (`id`)
as the secondary locale. The primary pages are Home, About, Experience, Projects,
Blog, Gallery, and Contact.

Content is read from the repository filesystem and processed at build time or
server side. No database, ORM, authentication system, CMS, or custom backend API
is required.

## Page requirements

- **Home:** personal introduction, profile/avatar, professional identity, social
  links, selected projects, and featured blog posts.
- **About:** biography, education, technical skills, programming languages,
  frameworks, databases, development tools, and personal interests. The "Tools I
  Use" presentation is a section of About, not a separate route.
- **Experience:** professional work history with company, position, employment
  period, responsibilities, and achievements.
- **Projects:** project showcase with description, technology stack, repository
  link, and optional live demo.
- **Blog:** article listing, featured articles, tags, publication dates, article
  detail, and pagination. The initial pagination size is 8 articles.
- **Gallery:** personal photography collection with responsive grid or masonry,
  category filter, lightbox, caption, and photography date.
- **Contact:** professional email, GitHub, LinkedIn, and other available social
  links.

Personal facts, work history, projects, photography, and contact values must not
be invented. Use explicit placeholders until source content is provided.

## Home Page and Responsive Design

The Home Hero consists of two content groups:

- **Group A — Text Content:** professional headline, professional summary, and
  CTA buttons.
- **Group B — Profile and Contact:** profile image, GitHub and LinkedIn follow
  links, email, and location.

### Desktop

At the `lg` breakpoint and above, the hero keeps the approved two-column layout:
Group A in the left column and Group B in the right column. The existing order,
sizing, spacing, alignment, rotation, and composition remain unchanged. The
profile image uses a maximum width of `24rem` (384 px). Follow links, email, and
location are visible, with email and location stacked with their icons.

### Tablet and Mobile

Below the `lg` breakpoint, the hero becomes a single column with left-aligned
content. Group B appears before Group A without duplicating markup:

1. Profile image.
2. Location and email in one row, separated by a subtle divider.
3. Professional headline.
4. Professional summary.
5. CTA buttons, remaining left-aligned.

On tablet (`md` up to below `lg`), the profile image uses a maximum width of
`18rem` (288 px). On mobile (below `md`), it uses a maximum width of `14rem`
(224 px). It retains its square aspect ratio, top positioning, border, and
restrained shadow.

GitHub and LinkedIn follow links are hidden on tablet and mobile. Location and
email remain visible in a single row, with location first followed by the email
`mailto:` link. Contact icons are desktop-only so the row remains usable on
small screens. The contact row uses semantic design tokens and must not cause
horizontal overflow.

### Home Hero CTAs

The Home Hero has exactly two CTAs, rendered in one left-aligned row that wraps
on narrow viewports:

- **Download CV** is the primary CTA. It uses the primary button style with the
  Lucide `download` icon and downloads the CV as a PDF.
- **Contact Me** (`Hubungi Saya` in Indonesian) is the secondary CTA. It uses the
  outline button style and has no icon.

Both labels come from the `HomePage` message namespace in both locales.

The CV source asset is `public/cv.pdf` and is never renamed, copied, or edited.
The Download CV CTA points to the `/api/cv` Route Handler, which returns that
file with `Content-Type: application/pdf` and an attachment
`Content-Disposition`. The downloaded filename is derived from the server-only
`CV_DOWNLOAD_NAME` environment variable with `.pdf` appended, falling back to
`Sekhudin-CV.pdf` when the variable is unset or sanitizes to an empty value. The
static `/cv.pdf` URL remains directly accessible, but the CTA must use the Route
Handler so the configured filename applies.

Until the Contact page exists (Milestone 7.3), the Contact Me CTA opens the
profile email through a `mailto:` link so the action stays functional. It must
switch to the locale-aware Contact route once that page is implemented.

### Profile Asset Responsibilities

- `/avatar.webp` is reserved for the small Global Navigation avatar and must not
  be reused for the Home Hero.
- `/profile.webp` is reserved for the Home Hero and is supplied through the
  profile content loader's available `avatar` field. The Home page must not
  change the Global Navigation to use this path.

## Error Pages & Error Handling

**General Requirements**

- Follow the site's clean editorial visual language.
- Use semantic design tokens and consistent Light and Dark Theme support.
- Keep the background clean and minimal.
- Use centered alignment and compact spacing with comfortable whitespace.
- Do not display global navigation on error pages unless architecturally necessary.

### 404 — Not Found

- Icon: Lucide `squirrel`.
- Error number: `404`.
- Error name: `Not Found` (single line).
- Title: `Page Not Found`.
- Description: Explain that the requested page could not be found or may have been moved.
- Action: `Go to Homepage`, linking to the homepage.
- Use Next.js not-found handling for genuine not-found conditions.
- Preserve HTTP status `404`, not `200`.

### Error — Server Error

- Icon: Lucide `circle-x`.
- Error number: `500`.
- Error name: `Server Error` (single line).
- Title: `Something Went Wrong`.
- Description: Explain that an error occurred while processing the request.
- Action: `Try Again`, retrying rendering through the error boundary.
- Never expose stack traces, internal error messages, or implementation details.

### Global Error

- Icon: Lucide `circle-x`.
- Error number: `500`.
- Error name: `Server Error` (single line).
- Use the same visual composition as the route-level Server Error page.
- Provide safe, user-facing error copy.
- Provide an appropriate recovery action.
- Remain renderable when the root layout fails.
- Follow Next.js requirements for a standalone root HTML document.

### Error Page Visual Specification

**Error Code Group**

- Use one horizontal group containing the icon, vertical divider, and error code.
- Place the icon in the left column.
- Place the error number above the error name in the right column.
- Center the entire group horizontally.
- Align the icon, divider, and error code vertically.
- Keep the icon close to the divider.
- Keep the error name on a single line.
- Maintain consistent composition across all error pages.

**Typography**

- Use approximately 1.5 times the base title font size for the icon, error number, and error name.
- Keep error number and error name at the same font size.
- Use bold typography for both.
- Avoid overly large typography.
- Use semantic design tokens rather than hard-coded colors.

**Spacing and Positioning**

- Center the content horizontally.
- Position the content group slightly above the vertical midpoint.
- Keep vertical spacing between the icon group, title, description, and action button compact.
- Center the title, description, and action below the error code group.

**Visual Style**

- Use a minimal background without decorative gradients, ornaments, or additional shapes.
- Optional icon shadow must follow the line icon's shape and remain subtle.
- Use muted foreground for descriptions.
- Keep the action button free of icons.
- Follow the existing button design system.
- Maintain readability and proportional sizing in Light and Dark Themes across mobile and desktop.

## Technology decisions

- Next.js `16.5.2` with App Router and `src/` directory.
- TypeScript `6.0.3` in strict mode.
- React `19.2.3`.
- Tailwind CSS `4.3.5`.
- shadcn/ui for reusable UI primitives in a later milestone.
- `next-intl` for locale-based routing in a later milestone.
- npm with the committed `package-lock.json`.
- Node.js `26.x` supplied by a native Nix Flake development shell.
- Biome `2.6.11` for formatting and linting.
- Vercel is the intended hosting platform; deployment is out of scope for the
  foundation milestone.

## Visual direction

The five screenshots in `docs/design-references/` are the primary visual
references. The implementation should preserve their clean editorial layout,
generous whitespace, neutral background, sans-serif hierarchy, subtle indigo
accent, light borders, restrained shadows, and minimal animation.

The global navigation is fixed and consists of a profile link on the left, a
floating pill navigation in the center, and theme/language controls on the right.
The implementation uses the current information architecture: About,
Experience, Projects, Blog, Gallery, and Contact.

### Reference-specific observations

- `01-home.webp` shows a desktop two-column hero: a large editorial introduction
  on the left and a slightly rotated profile image with subtle shadow on the
  right, followed by social and contact details.
- `02-about.webp` is visually an editorial article listing: a large heading,
  supporting copy, a series control, and date/content rows. It is a layout
  reference for text-heavy content, not a literal definition of the About data.
- `03-project.webp` shows a spacious three-column project catalog with light
  project icons, descriptions, optional previews, compact technology tags, and
  minimal card treatment.
- `04-tool-i-use.webp` shows centered introductory copy, category headings framed
  by horizontal rules, and three-column skill cards. This is the visual basis for
  the Tools section inside About.

The screenshots are desktop light-theme references. They visibly establish the
fixed navigation composition, typography hierarchy, spacing, neutral palette,
subtle indigo active state, borders, and shadows. They do not show mobile layout
or dark-theme output; those remain implementation requirements from this
specification rather than observations from the images. The legacy labels visible
in the screenshots (`Quran`, `Tools`, and `Inquiry`) are not the final route IA;
the current navigation labels remain the six routes defined above.

## Theme Behavior

The website supports Light and Dark themes.

- **Available themes:** Light and Dark.
- **Default theme:** Light for first-time visitors.
- **Theme switching:** Users can switch themes manually.
- **Persistence:** Theme preference remains active after page reloads.
- **System detection:** Disabled. Only Light and Dark are available.
- **Accessibility:** Both themes must maintain clear visual hierarchy,
  readability, and accessible color contrast.
- **Color management:** Theme colors use centralized semantic CSS variables.

## Internationalization

Locale prefixes are always present:

```text
/en
/en/about
/en/experience
/en/projects
/en/blog
/en/gallery
/en/contact
/id
/id/about
/id/experience
/id/projects
/id/blog
/id/gallery
/id/contact
```

Every primary page supports both locales. UI strings use JSON dictionaries. Blog
articles and gallery items may have an optional translation; the base item remains
identified by its stable slug or ID. The language switcher offers only locales
available for the current page or related content. It preserves the current route
when a translation exists and must not silently substitute content from another
language.

## Content model

All authored content lives outside `src/` under `content/`.

```text
content/
├── blogs/<slug>/
│   ├── en.md
│   └── id.md
├── profile/
│   ├── en.json
│   └── id.json
├── experience/
│   ├── en.json
│   └── id.json
├── projects/
│   ├── en.json
│   └── id.json
└── gallery/
    ├── morning-light.md
    ├── morning-light.webp
    ├── city-after-rain.md
    └── city-after-rain.jpg
```

Blog content uses Markdown with YAML frontmatter, GitHub Flavored Markdown (GFM),
and syntax highlighting for code blocks. A translation file is optional; draft
articles are excluded from generated collections. Metadata must include the
article title, description, publication date, tags, featured state, and draft
state, with optional `updatedAt`. The article folder slug is the same article
identity across locales. Collections sort by publication date, support featured
and tag filters, and generate these pagination routes:

Every `en.md` and `id.md` article file uses the same frontmatter structure:

```yaml
---
title: "Building a Development Environment with Nix"
description: "An introduction to reproducible development environments."
publishedAt: "2026-12-16"
updatedAt: "2026-12-18"
tags:
  - Nix
  - NixOS
featured: true
draft: false
---
```

| Field         | Type                     | Requirement                   |
| ------------- | ------------------------ | ----------------------------- |
| `title`       | string                   | Required                      |
| `description` | string                   | Required                      |
| `publishedAt` | `YYYY-MM-DD` date string | Required                      |
| `updatedAt`   | `YYYY-MM-DD` date string | Optional                      |
| `tags`        | string array             | Required; empty array allowed |
| `featured`    | boolean                  | Required                      |
| `draft`       | boolean                  | Required                      |

Each article lives in a folder named by its slug. The `en.md` and `id.md` files
are separate translations with the same structure. `updatedAt` is included only
when the article has been updated. Draft articles never enter public collections.

```text
/en/blog/page/2
/id/blog/page/2
```

All translated JSON collections use stable IDs shared by locales. Each gallery
photo has exactly one Markdown metadata file and exactly one matching image file.
Both files are in the same directory and have an identical basename. Gallery
metadata is kept in the Markdown file, with localized title, alt text, and
caption, plus category, photography date, featured state, and draft state.
Missing, duplicate, or mismatched pairs are validation errors. WebP is preferred;
JPG and JPEG remain supported. For example:

```text
content/gallery/
├── morning-light.md
└── morning-light.webp
```

Gallery metadata translations are optional localized frontmatter values. WebP is
preferred, JPEG/JPG is allowed, and rendered photos use `next/image`. Gallery
images must be optimized for the web and have EXIF geolocation metadata removed
before publication. Gallery images are synchronized to
`public/generated/gallery/`, which is generated and ignored.

Each gallery metadata file uses this frontmatter structure:

```yaml
---
title:
  en: "Morning Light"
  id: "Cahaya Pagi"
alt:
  en: "Morning sunlight entering through a window."
  id: "Cahaya matahari pagi masuk melalui jendela."
caption:
  en: "A quiet morning at home."
  id: "Pagi yang tenang di rumah."
category: "daily-life"
takenAt: "2026-12-16"
featured: false
draft: false
---
```

| Field      | Type                     | Requirement                           |
| ---------- | ------------------------ | ------------------------------------- |
| `title`    | localized string         | At least one of `en` or `id` required |
| `alt`      | localized string         | At least one of `en` or `id` required |
| `caption`  | localized string         | At least one of `en` or `id` required |
| `category` | string                   | Required                              |
| `takenAt`  | `YYYY-MM-DD` date string | Required                              |
| `featured` | boolean                  | Required                              |
| `draft`    | boolean                  | Required                              |

Only `en` and `id` locale keys are supported. Each of `title`, `alt`, and `caption`
must have at least one locale, and all three fields must use the identical locale
key combination. Each available locale must provide all three non-empty string
values. Partial locale metadata is invalid. A photo translation is optional, but
metadata with inconsistent locale combinations is invalid. There is no automatic
fallback to another locale. The image has no frontmatter
field or path; its location is inferred from the identical basename of the
metadata file in the same directory.

## Shared frontmatter validation

Blog and gallery frontmatter use typed schemas. All dates must use ISO
`YYYY-MM-DD`; boolean fields must explicitly be `true` or `false`. Missing required
fields or incorrect types cause validation to fail. Unknown fields are rejected
so frontmatter typos cannot be ignored. Metadata and personal content must be
provided from an authoritative source and must never be invented.

The gallery synchronization step must run before content that references generated
gallery paths is built. Generated assets are never authored directly in `public/`.

## Engineering constraints

- Prefer Server Components; use Client Components only for the smallest component
  that requires browser interaction. Do not convert an entire page to a Client
  Component when only one control or interactive region needs it.
- Keep content separate from application code.
- Validate all filesystem and external content.
- Use strict TypeScript without `any`.
- Centralize design tokens in `src/app/globals.css` and Tailwind v4 `@theme`.
- Prioritize accessibility, responsive behavior, and semantic HTML.
- Generate canonical URLs and `hreflang` metadata for localized pages.
- Prefer static generation, deterministic loaders, optimized images, and minimal
  client-side JavaScript for performance.
- Avoid unnecessary dependencies and infrastructure.
- Do not invent personal facts; use explicit placeholders until source content is
  provided.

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
