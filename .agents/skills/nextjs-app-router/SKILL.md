---
name: nextjs-app-router
description: Build Next.js 16 App Router features with correct server/client boundaries.
---

## Instructions

- Read the installed Next.js guidance under `node_modules/next/dist/docs/` before
  using unfamiliar APIs.
- Use Server Components by default; add `"use client"` only for browser state,
  event handlers, or client-only APIs.
- Keep route files focused on composition, metadata, loading, error, and not-found
  boundaries.
- Prefer static generation for filesystem content and keep data access deterministic.
- Use `next/image`, `next/link`, and `next/font` instead of hand-rolled equivalents
  when they fit the requirement.
- Keep metadata and canonical URL generation close to route boundaries.
- Verify with `npm run lint`, `npm run typecheck`, and `npm run build`.
