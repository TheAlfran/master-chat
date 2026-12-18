---
name: master-chat
description: >-
  Implements features in master-chat (Next.js 16, Better Auth, Drizzle,
  AAA actions, group chat, push notifications, reusable components). Use when
  adding code, building UI, fixing layout, updating docs, or when the user
  mentions ARCHITECTURE, domain layer, server actions, the dashboard, or
  repetitive mistakes.
---

# Master Chat

## Before writing code

1. Read [ARCHITECTURE.md](../../../ARCHITECTURE.md) for the layer you touch.
2. Read the Design system section of [ARCHITECTURE.md](../../../ARCHITECTURE.md#design-system) for UI (fonts, palette, hairline borders, radius, breakpoints).
3. If using Next.js APIs, read the relevant guide in `node_modules/next/dist/docs/` first — **this is Next.js 16 with breaking changes** (see [AGENTS.md](../../../AGENTS.md)).

## Stack (short)

Next.js 16 App Router · React 19 · Tailwind 4 · Better Auth · Drizzle + Neon Postgres · PWA · `proxy.ts` route guard (not middleware)

## Golden rule — domain flow

```
page / hook  →  action (AAA)  →  service  →  usecase  →  database
```

**No controllers.** Server actions live in `lib/domain/actions/<table>.actions.ts`, not `app/<route>/actions.ts`.

| I need to… | Put it here |
|------------|-------------|
| DB table | `database/schema.ts` |
| Types + permissions | `lib/entities/<table>.type.ts` |
| One DB/API operation | `lib/domain/usecases/<table>/<action>.usecase.ts` |
| Compose use cases | `lib/domain/services/<table>.service.ts` |
| Protected server action | `lib/domain/actions/<table>.actions.ts` (inline AAA) |
| UI mutation handler | `<component>.hooks.ts` next to the component |
| Chat (groups, messages) | `lib/domain/actions/chat.actions.ts` |
| Push subscriptions | `lib/domain/actions/push.actions.ts` |
| Chat UI | `app/dashboard/page.tsx` → `ChatApp` |
| Any UI | Reuse/extend `components/` first — see "Reusable components" below |

**Canonical AAA copy-paste:** `lib/domain/actions/users.actions.ts`

## AAA exceptions (do not add AAA here)

| File | Why |
|------|-----|
| `auth.actions.ts` | User not signed in yet |

`proxy.ts` uses `getSessionFromHeaders()` for route guards only — **not** AAA (no roles/permissions).

## Route protection (`proxy.ts`)

```typescript
const authPaths = ["/sign-in", "/sign-up"];
const publicPaths = ["/sign-in", "/sign-up"];
// /api/auth/* always passes through
```

Adding a public page? Append to `publicPaths` — do not only document it in README.

## Frontend conventions

- **Atomic design:** `components/atoms|molecules|organisms/<Name>/`
- **Hooks:** `<camelCase>.hooks.ts` in the same folder (no layer suffix in filename)
- **`"use client"`** only for state, events, or calling mutation hooks
- UI imports **entity types only** — never `database/` or use cases
- **Light-only UI:** `html { color-scheme: light; }` — no `dark:` classes
- **Surfaces:** use `surface-container-*` layers separated by 1px `border-hairline` dividers (see ARCHITECTURE.md → Design system)
- **Pages:** `await searchParams` (Promise in Next.js 16)

## Reusable components (required)

Before writing UI, look in `components/`. Use what exists; extend it with a prop or variant when it needs a change; extract repeated markup into an atom or molecule. Never build a near-duplicate.

| Need | Use |
|------|-----|
| Any button, or a link styled as one | `Button` (`variant`, `size`, `block`) / `getButtonStyles()` |
| Text field | `Input`; with a label: `LabelInput` |
| Person or group picture | `Avatar` |
| Icon | `Icon` — add shapes to its `paths` map |
| Brand mark | `Logo` |
| Error or hint text | `Notice` |
| Empty list / placeholder screen | `EmptyState` |
| Group row, message, composer | `GroupListItem`, `MessageBubble`, `MessageComposer` |
| Auth page frame | `AuthShell` |

Style helpers in `*.hooks.ts` are named `get…Styles()`, not `use…` — they are not hooks and must work in async Server Components. Update the catalogue in ARCHITECTURE.md when you add or change one.

## Group chat

Flow: `ChatApp` → `useChatApp` (live query or polling) → `chat.actions.ts` (AAA) → `chat.service.ts` → `usecases/chat_group|chat_group_member|chat_message`.

- Membership is checked in the service for reading and sending.
- Live: `/api/chat/live` `{ groupId, kind }` → `liveQueryAction` seals `liveMessagesQuery` or `liveTypingQuery` (join membership; bound params only) → `LiveQuery` + `useLiveQuery`; renewals go through the same route (not a Server Action).
- Edit/unsend: author only; edits keep old text in `chat_message_edit`; unsend is a soft delete that empties the body and deletes history. Every change bumps `updated_at`, the polling cursor.
- Typing: `/api/chat/typing` upserts `chat_typing`; the browser hides rows older than `CHAT_LIMITS.TYPING_TTL_MS` on Neon's clock. Live queries can't use `now()`.
- Fallback polling: open group every 3 s when Realtime is unset, errors, or isn't live within 10 s; group list always every 15 s.
- `NEON_REALTIME_SECRET` is server-only. Sealing corrects for server clock drift against Postgres; the browser converts `expiresAt` with the returned `now`.
- Rate limits: every chat/push action calls `checkRateLimit(RATE_LIMITS key, userId)` right after Authorization and returns the failure as-is. Sign-in/up actions limit per IP/email themselves (server-side `auth.api` calls skip Better Auth's limiter).
- `sendMessageAction` schedules `notifyGroup()` with `after()` → `push_subscription` rows of other members → `public/sw.js`.
- Do not `"use cache"` chat reads — they must be live.

## Local dev — Neon Postgres

```bash
bun run db:migrate
```

`DATABASE_URL` is the Neon branch's **pooled** connection string (`-pooler` host, `sslmode=verify-full`). No Docker.

## Docs update workflow

| Doc | How to update |
|-----|----------------|
| README | `README.md` —  hand-edit README for structural changes |
| ARCHITECTURE | Edit `ARCHITECTURE.md` directly |
| ERPNext eLibrary | `node scripts/build-elibrary-guide.mjs` → MCP `update_document` with **full** payload from `scripts/elibrary-update-payload.json` (doc `0ajees6jce`, version bumps via `patchToV6` in build script) |

**Never** call `update_document` with placeholder or truncated description.

## Pre-flight checklist

Before finishing a feature, verify:

- [ ] Protected writes/reads go through actions with inline AAA (unless listed exception)
- [ ] New public route added to `proxy.ts` `publicPaths`
- [ ] No `dark:` classes; tokens from `app/globals.css`
- [ ] UI does not import `database/` or use cases
- [ ] Reused or extended existing components; no near-duplicates; catalogue updated
- [ ] Dashboard checked at mobile width (list and thread take turns below `md`)
- [ ] If docs requested: README regenerated, ARCHITECTURE updated, eLibrary payload rebuilt

## Common mistakes

See [pitfalls.md](pitfalls.md) for the full anti-pattern list from past sessions.
