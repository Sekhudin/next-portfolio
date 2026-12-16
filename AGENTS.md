<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Next Portfolio Engineering Handbook

## Source of truth

- Read `docs/PROJECT_SPECIFICATION.md` for product and technology decisions.
- Read `docs/ARCHITECTURE.md` before changing application boundaries.
- Use `docs/design-references/` as the primary visual reference.
- Keep canonical OpenCode agents in `.agents/agents/` and skills in
  `.agents/skills/`. Do not duplicate definitions elsewhere.

## Working rules

1. Inspect the existing tree, configuration, and Git status before editing.
2. Stay on the current branch and preserve unrelated local changes.
3. Prefer simple, maintainable solutions over speculative abstractions.
4. Use Server Components by default and justify Client Components.
5. Keep content outside `src/` and validate all filesystem content.
6. Do not invent personal data; use explicit placeholders.
7. Keep design decisions in centralized CSS/Tailwind tokens.
8. Prioritize semantic HTML, keyboard access, responsive layouts, and reduced
   motion.
9. Do not add databases, CMS infrastructure, authentication, or backend APIs
   without an explicit requirement.
10. Do not commit or push unless the user explicitly requests it.

## Verification

Run the checks relevant to every change. The standard foundation checks are:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run build
git diff --check
```

Never claim a check passed unless it was actually run. Report limitations and
environment-specific workarounds explicitly.
