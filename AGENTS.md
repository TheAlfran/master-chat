<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

For project structure, domain flow, chat/push patterns, the component catalogue, and common pitfalls, use skill **master-chat** (`.cursor/skills/master-chat/SKILL.md`).

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Reusable components (required)

Before writing any UI, check `components/` (catalogue: ARCHITECTURE.md → "components/ — Atomic design").
- If a component already does the job, **use it**. Do not rebuild it inline.
- If it needs a change, **extend it** (new prop or variant) and keep existing call sites working. Never copy it into a near-duplicate.
- If the same markup appears twice, **extract** it into an atom or molecule and use it in both places.
- Icons go in `components/atoms/Icon`; errors and hints use `Notice`; empty screens use `EmptyState`; buttons and button-styled links use `Button` / `getButtonStyles()`.
- When you add or change a reusable component, update the catalogue in ARCHITECTURE.md.
