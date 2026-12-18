# Repetitive errors — avoid these

## Architecture & domain

| Mistake | Correct approach |
|---------|------------------|
| Server actions in `app/<route>/actions.ts` | `lib/domain/actions/<table>.actions.ts` |
| Shared AAA wrapper module | Inline `try/catch` in each action — copy `users.actions.ts` |
| Pages call services for gated data | Pages call **actions**; actions call services |
| Adding a "controller" layer | Actions + services only |
| UI imports `database/` or use cases | UI imports `@/lib/entities/*` types only |
| AAA on `signInAction` | Auth actions intentionally skip AAA (no session yet) |
| Use case in wrong folder | Folder = table you `from()` in the query |

## Next.js 16

| Mistake | Correct approach |
|---------|------------------|
| Using training-data Next.js 15 patterns | Read `node_modules/next/dist/docs/` first |
| `searchParams` without await | `const params = await searchParams` |
| Stale `.next/types` after deleting a page | Restart dev server or clear `.next` |

## Auth & routes

| Mistake | Correct approach |
|---------|------------------|
| Public page works locally but redirects to sign-in | Add path to `publicPaths` in `proxy.ts` |
| `proxy.ts` checks roles/permissions | Proxy = session cookie only; AAA in actions |
| Linking to `/` after sign-in | Default destination is `/dashboard` |

## UI & design

| Mistake | Correct approach |
|---------|------------------|
| `dark:` Tailwind classes | Light-only — `color-scheme: light` |
| 1px borders between sections | Tonal `surface-container-*` backgrounds |
| Wrong hook filename | `<name>.hooks.ts` co-located, no `.ui.hooks.ts` |
| Inputs invisible on nested cards | Use `bg-surface-container-lowest` on inputs inside low surfaces |

## Components

| Mistake | Correct approach |
|---------|------------------|
| Building a new button/input/notice inline | Use `Button`, `Input`, `Notice` — extend with a prop if needed |
| Copying a component to tweak it | Add a prop or variant to the original |
| Inline `<svg>` icons | Add the shape to `components/atoms/Icon` |
| Formatting dates/times in render (`Intl`, `toLocale…`) | `TimeText` — the server's locale and time zone differ from the viewer's and break hydration |
| `use…` names for style helpers | `get…Styles()` — calling `use…` in async components breaks rules-of-hooks |
| Sync `setState` in `useEffect` | Derive from props, or set state after an `await` |

## Local dev

| Mistake | Correct approach |
|---------|------------------|
| Direct (non-pooled) Neon URL in serverless | Use the `-pooler` connection string |
| `&&` in PowerShell one-liners | Use `;` between commands |
| Old MySQL migrations in `drizzle/` | Migrations were regenerated for Postgres; never mix dialects |

## Documentation

| Mistake | Correct approach |
|---------|------------------|
| Hand-editing README structure | `node scripts/write-readme.mjs` |
| eLibrary `update_document` with placeholder | Read full JSON from `elibrary-update-payload.json` |
| Docs mention removed routes (`/landing`, `/users`) | The app routes are `/dashboard`, `/sign-in`, `/sign-up` |
| Version bump without `patchToV6` pattern | Extend `scripts/build-elibrary-guide.mjs` |

## Git / commits

| Mistake | Correct approach |
|---------|------------------|
| Committing without user request | Only commit when explicitly asked |
| Committing `.env` | Warn user — use `example.env` |
