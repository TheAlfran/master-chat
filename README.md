# Master Chat

A minimal, modern group chat with live messages, typing indicators, reactions, editing, unsending, edit history, themes and push notifications.

**Stack:** Next.js 16, React 19, Neon Postgres, Neon Realtime, Drizzle ORM, Better Auth, Tailwind CSS 4, Web Push (PWA). Bun manages the packages.

The README has four parts:

| Part | What it covers |
|------|----------------|
| [1. About the app](#1-about-the-app) | What it does and what it's built with |
| [2. Installation](#2-installation) | Run it locally and deploy it to Vercel |
| [3. Implementation](#3-implementation) | How live chat, typing, edit/unsend, rate limits, push and the code structure work |
| [4. AI prompts](#4-ai-prompts) | Prompts to paste into an AI coding agent to install the app or build it from scratch |

Deeper reference: [ARCHITECTURE.md](./ARCHITECTURE.md) (structure, flows, component catalogue, design system).

---

## 1. About the app

### Features

| Feature | What the user sees |
|---------|--------------------|
| Accounts | Register and sign in with email and password (`/sign-up`, `/sign-in`) |
| Groups | Create a group with the + button next to "Chats", browse other groups under "Discover", join and leave |
| Live chat | Messages appear instantly for everyone in the group |
| Typing indicator | "Maya is typing" with animated dots above the message box |
| Edit | Edit your own messages; others see the change live with an "Edited" label |
| Edit history | Click "Edited" to see every version of a message |
| Reactions | React with 👍 ❤️ 😂 😜 😮 🙏 (one per person); click a reaction again to remove it. The author gets a notification, and their chat list shows "Kai reacted ❤️ to …" |
| Design | Clean, minimal three-column layout: chats (320px), conversation, group details (320px). Plus Jakarta Sans headings, DM Sans text, white chat canvas, dark bubbles for your messages, light grey for others, teal accent. Messages from the same person group into clusters |
| Responsive | Below 1280px the details open as a slide-over; below 1024px the chat list opens from the ☰ button; on phones bubbles use up to 85% of the width |
| Themes | Palette button at the bottom of the sidebar: pick a ready-made theme (Default, Midnight, Rose, Forest, Sunset, Lavender, Graphite) or choose your own color for each part (accent, sidebar, chat, details, your messages, their messages). Text color adjusts automatically; saved in this browser |
| Infinite scroll | A chat opens with its latest 30 messages; scrolling up loads 30 older ones at a time without jumping, until "This is the start of …" |
| Group details | Column on the right (ⓘ button): group avatar, search in the conversation (a result scrolls to the message and highlights it), members, and "Leave group" with an inline Cancel / Leave confirmation |
| Mute | From the ••• menu on a chat card (it replaces the time on hover; always shown on phones): no notifications for 5, 10 or 30 minutes, 1 hour, or until you turn them back on (asks to confirm); muted chats show a crossed-out bell |
| Archive | From the same ••• menu (asks to confirm): hides the chat behind the "Archived (N)" toggle; a new message brings it back, like Messenger |
| Unsend | Remove your message for everyone ("You unsent a message") |
| Push notifications | Turn on the bell to be notified of new messages and of reactions to your messages, even when the tab is closed (muted chats stay silent) |
| Installable | Works as a PWA on desktop and phone |
| Spam and flood protection | Per-IP flood shield, rate limits on every action, a cooldown for repeat offenders, and no duplicate-message spam |

### Tech stack

| Layer | Technology | Used for |
|-------|-----------|----------|
| Framework | **Next.js 16** (App Router, `proxy.ts`, Cache Components) | Pages, server actions, API routes |
| UI | **React 19**, **Tailwind CSS 4** | Atomic-design components |
| Database | **Neon Postgres** | All data; one Neon branch per environment |
| Live updates | **Neon Realtime** (`@neon/realtime`, `@neon/realtime-react`) | Live messages and typing over WebSocket |
| ORM | **Drizzle ORM** + `drizzle-kit` | Schema, queries, migrations |
| Auth | **Better Auth** | Email/password sessions, its own rate limits |
| Push | **web-push** + a service worker (`public/sw.js`) | Browser notifications |
| Tooling | **Bun**, TypeScript, ESLint | Install, scripts, checks |

**Why Neon Realtime and not our own WebSocket server?** Vercel's serverless functions can't keep a WebSocket open. With Neon Realtime the connection stays on Neon's side: our server signs ("seals") a query, and the browser subscribes to it directly. If Realtime isn't set up or can't connect, the app falls back to polling, so it still works.

---

## 2. Installation

### Prerequisites

- **Bun**: `npm install -g bun` (this repo uses `bun.lock`)
- A **Neon** project: https://neon.tech (the free plan is enough)
- Optional: a **Vercel** account to deploy

### Local setup

```bash
bun install
cp example.env .env
```

Fill in `.env`:

| Variable | Where to get it | Required |
|----------|-----------------|----------|
| `DATABASE_URL` | Neon console → your branch → **Connect** → the **pooled** string (host contains `-pooler`; keep `sslmode=verify-full`) | Yes |
| `BETTER_AUTH_SECRET` | Any long random string, e.g. `openssl rand -base64 32` | Yes |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally; your site URL in production | Yes |
| `NEON_REALTIME_URL`, `NEON_REALTIME_SECRET` | Neon console → your branch → **Realtime** (see below) | No. Without them the chat polls every 3 s and shows no typing indicator |
| `VAPID_SUBJECT`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `bunx web-push generate-vapid-keys`; the subject is `mailto:you@example.com` | No. Only needed for push notifications |

Create the tables and start the app:

```bash
bun run db:migrate
bun run dev
```

Open http://localhost:3000 and register; you land on the dashboard.

### Turn on Neon Realtime

1. Neon console → your project → the branch you use → **Realtime** → **Enable**. This turns on logical replication for the project, and it can't be turned off.
2. Add the allowed origins: `http://localhost:3000` and your production domain (e.g. `https://your-app.vercel.app`).
3. Copy the Realtime **URL** and **secret** into `NEON_REALTIME_URL` and `NEON_REALTIME_SECRET`, then restart `bun run dev`.

### Make yourself an admin

New accounts get the role `user`. To promote yourself, run this in the Neon SQL editor:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'you@example.com';
```

### Scripts

| Command | What it does |
|---------|--------------|
| `bun run dev` | Dev server on http://localhost:3000 |
| `bun run build` / `bun run start` | Production build / serve it |
| `bun run lint` | ESLint |
| `bun run db:generate` | Create a migration after editing `database/schema.ts` |
| `bun run db:migrate` | Apply migrations to `DATABASE_URL` |
| `bun run db:studio` | Browse the database |

### Deploy to Vercel

1. Use a separate Neon **branch** for production. Point `DATABASE_URL` at it and run `bun run db:migrate` once.
2. Enable Realtime on that branch and add your Vercel domain to its allowed origins.
3. In Vercel → Project → Settings → Environment Variables, add every variable from `.env`, with `BETTER_AUTH_URL` set to your Vercel URL.
4. Deploy. Push notifications need HTTPS, which Vercel provides.

`vercel.json` runs the server in Singapore (`sin1`), next to the Neon database (`aws-ap-southeast-1`). If you move the database to another region, change `regions` to match, or every query crosses the world.

### Troubleshooting

| Problem | Fix |
|---------|-----|
| "You're paused for N min" | That account kept hitting limits; it unpauses by itself |
| `Failed to get session` | `DATABASE_URL` is missing or wrong, or migrations haven't run |
| Messages arrive every few seconds instead of instantly | Realtime isn't configured or the origin isn't allowed, so the app fell back to polling |
| No typing indicator | Typing needs Realtime; there's no indicator in polling mode |
| "Too many requests" | A rate limit was hit; wait for the time shown |
| No notification popup | Allow notifications for the site in the browser **and** in your OS settings |

---

## 3. Implementation

### Request flow

Every read and write follows the same path:

```
page / hook  →  server action (AAA + rate limit)  →  service  →  use case  →  database
```

- **Server action** (`lib/domain/actions/*.actions.ts`) runs these steps inline, in order:
  1. Authentication (`auth()`)
  2. Authorization (`hasPermission`)
  3. Rate limit (`checkRateLimit`)
  4. The work itself
  5. Accounting (`logAction`, which writes a structured line to the server log)

  There is no shared wrapper; copy the pattern from `users.actions.ts`.
- **Service** (`lib/domain/services/*.service.ts`) combines use cases and checks business rules such as membership and authorship.
- **Use case** (`lib/domain/usecases/<table>/<action>.usecase.ts`) is one database operation. Its folder is named after the table it starts `from`.
- **Types** live in `lib/entities/*.type.ts`.

### Live chat (Neon Realtime)

```
Browser (ChatApp)                        Next.js server                       Neon
─────────────────                        ──────────────                       ────
POST /api/chat/live {groupId, kind} ──►  liveQueryAction (AAA, rate limit)
                                         sealLive(): check membership,
                                         seal the SQL with NEON_REALTIME_SECRET
                   ◄── sealed query ───
useLiveQuery(sealed) ═══════════ WebSocket (neon.realtime.v3) ═══════════► Realtime
                   ◄══════════ a new result each time the rows change ══════
```

1. When a group opens, `chatApp.hooks.ts` asks `/api/chat/live` for two sealed queries: `messages` (the newest 30, including edits, unsends and reactions) and `typing`. Older messages load on scroll through `listOlderMessagesAction` (keyset paging on `created_at`) and stay loaded when the live result changes.
2. The server checks membership and seals the SQL (`live_messages.usecase.ts`, `live_typing.usecase.ts`). The SQL joins `chat_group_member` with the user ID as a bound parameter, so users can only subscribe to groups they belong to.
3. `LiveQuery.tsx` subscribes with `useLiveQuery`. Whenever a row changes, Neon pushes the new result and the thread re-renders.
4. Seals last 60 s. `useLiveQuery` renews them through the same route.
5. **Fallback:** if Realtime isn't configured, errors, or isn't live within 10 s, the group polls `listMessagesAction(groupId, after)` every 3 s. The cursor is `updated_at`, so edits and unsends come through too.
6. **Clock drift:** the server measures its clock against Postgres and seals on Neon's time. The browser converts the expiry to its own clock (`liveSeal.ts`), so a computer with a wrong clock doesn't break the subscription.

Live queries must be deterministic (no `now()`), and every table they read needs a primary key.

### Typing indicator

- The message box calls `notifyTyping` on every change. While there is text, `postTyping` sends `/api/chat/typing {typing: true}` at most every 3 s.
- It sends `typing: false` when the box is emptied, on group switch, and on `pagehide`. Sending a message also clears it on the server.
- The server upserts one row per (group, user) in `chat_typing`, and the `typing` live query pushes it to the other members.
- Live queries can't use `now()`, so the browser (`useTypingUsers`) hides rows older than 6 s, judged on Neon's clock.

### Edit, unsend, history and reactions

| Action | What happens in the database |
|--------|------------------------------|
| Edit (`editMessageAction`) | Author only, and not on unsent messages. In one transaction the old text is saved to `chat_message_edit`, then the message gets its new body, `edited_at` and `updated_at` |
| Unsend (`unsendMessageAction`) | Author only. The body is emptied, `deleted_at` and `updated_at` are set, and the message's edit history is deleted |
| History (`messageHistoryAction`) | Any member. Returns every version, oldest first, ending with the current text |
| React (`reactMessageAction`) | Any member. One atomic update toggles the user's entry in the message's `reactions` JSON column (`{ userId: reaction }`); the same reaction again removes it. Adding one also sets `last_reacted_by` / `last_reacted_at`, which drive the chat-list preview and the author's notification. Unsending clears them |

Every change bumps `updated_at`, so both the live query and polling pick it up. Reactions live on the message row on purpose: no extra table or live query.

### Protection against floods and spammers

Requests pass these layers, outermost first:

1. **Vercel** absorbs distributed DDoS attacks at the platform level. You can add Firewall rules in the Vercel dashboard.
2. **Flood shield** (`proxy.ts` → `flood-shield.service.ts`): an in-memory counter per IP that runs before anything touches the database. Over 150 requests or 60 writes in 10 s gets `429` for 60 s, and request bodies over 64 KB get `413`. It counts per server instance, so it stops bursts from one IP, not a distributed attack.
3. **Better Auth** (`auth.ts`) limits direct `/api/auth/*` calls per IP.
4. **App limits** (`checkRateLimit` in `rate-limit.service.ts`) run in every action, per user, IP or email. Each check is one atomic upsert timed by Postgres, stored in the `rate_limit` table so it holds across Vercel instances.
5. **Cooldown for repeat offenders:** going over a write limit counts as a strike. 5 strikes in 15 minutes pause that user (or IP) on every action for 15 minutes.
6. **Duplicate messages:** sending the same text to the same group within 30 s is refused.

| Action | Limit |
|--------|-------|
| Sign-in | 10/min per IP, and 5 per 5 min per email |
| Sign-up | 5 per 10 min per IP |
| Send message | 10 per 10 s |
| Edit / unsend | 20/min each |
| History | 30/min |
| Reactions | 30/min |
| Member list, search | 30/min each |
| Older messages (scroll up) | 30/min |
| Archive / mute | 30/min |
| Typing pings | 40/min |
| Live-query seals | 60/min |
| Create group | 10/hour |

The full list is in `lib/entities/rate-limit.type.ts`.

### Push notifications

The bell in the sidebar registers `public/sw.js` and saves a `push_subscription`. After a message is saved, `sendMessageAction` uses Next's `after()` to push it to the other members who subscribed, so sending isn't slowed down. Reactions work the same way: `reactMessageAction` pushes "Kai reacted ❤️ to your message" to the author only (`notifyMember`), with one notification per message so a changed reaction replaces the old one. Members who muted the group get nothing.

### Database tables

| Table | Holds |
|-------|-------|
| `user`, `session`, `account`, `verification` | Better Auth |
| `chat_group`, `chat_group_member` | Groups and who is in them, plus each member's archive and mute settings |
| `chat_message` | Messages, with `edited_at`, `deleted_at` (unsent), `reactions`, `last_reacted_by` / `last_reacted_at` (latest reaction) and `updated_at` (the change cursor) |
| `chat_message_edit` | Earlier versions of edited messages |
| `chat_typing` | Who is typing: one row per group and user |
| `push_subscription` | One row per browser with notifications on |
| `rate_limit` | Rate-limit counters |

### Where the code lives

| I need… | Where it is |
|---------|-------------|
| Chat page | `app/dashboard/page.tsx` → `components/organisms/ChatApp` |
| Details column (members, search) | `components/organisms/ChatInfoPanel` |
| Sidebar, chat cards, ••• menu | `components/organisms/ChatSidebar`, `components/molecules/GroupListItem`, `GroupActionsMenu` |
| Colors, fonts, themes | `app/globals.css`, `app/layout.tsx`, `lib/entities/theme.type.ts`, `components/molecules/ThemePicker` |
| Chat state, live updates, typing, fallback | `components/organisms/ChatApp/chatApp.hooks.ts`, `LiveQuery.tsx`, `liveSeal.ts` |
| Live seal and typing routes | `app/api/chat/live/route.ts`, `app/api/chat/typing/route.ts` |
| Server actions | `lib/domain/actions/chat.actions.ts`, `push.actions.ts`, `auth.actions.ts` |
| Business rules | `lib/domain/services/chat.service.ts` |
| Schema and migrations | `database/schema.ts`, `drizzle/` |
| Route protection | `proxy.ts` |
| Auth config | `auth.ts` |

### UI components

The UI follows atomic design (`components/atoms`, `molecules`, `organisms`), and each component keeps its logic in a `*.hooks.ts` file beside it. Before building UI, check the catalogue in [ARCHITECTURE.md](./ARCHITECTURE.md#components--atomic-design):

- if a component already does the job, use it;
- if it needs a change, extend it with a prop or variant;
- if markup repeats, extract it into a component.

Icons go in `Icon`, errors in `Notice`, empty screens in `EmptyState`, and every button in `Button`. Times render through `TimeText`; never format dates during render, or the server and browser output won't match.

---

## 4. AI prompts

Paste one of these into an AI coding agent (Claude Code, Cursor, etc.).

### Prompt: install and run this repo

```text
Set up and run the "master-chat" Next.js app in this repository on my machine.

1. Read README.md and AGENTS.md first. This project uses Next.js 16, which differs from older
   versions, so check node_modules/next/dist/docs/ before changing any code.
2. Make sure Bun is installed (npm install -g bun), then run `bun install`.
3. Copy example.env to .env. Ask me for my Neon pooled DATABASE_URL. Generate a random
   BETTER_AUTH_SECRET yourself and set BETTER_AUTH_URL=http://localhost:3000.
   Never print secrets back to me and never commit .env.
4. Optional, ask me first: Neon Realtime (NEON_REALTIME_URL and NEON_REALTIME_SECRET from the
   Neon console, with http://localhost:3000 in its allowed origins), and push notifications
   (generate VAPID keys with `bunx web-push generate-vapid-keys`).
5. Run `bun run db:migrate`, then `bun run dev`.
6. Check that it works: open http://localhost:3000, register a test account, create a group
   and send a message. Run `bunx tsc --noEmit` and `bun run lint`.
7. Tell me what you set up, what optional parts are still missing, and how to deploy to Vercel
   (a separate Neon branch for production with migrations run on it, Realtime allowed origins,
   and the environment variables).
```

### Prompt: build this app from scratch

```text
Build "Master Chat": a minimal, modern group-chat web app that runs on the Vercel free plan.

Stack: Next.js 16 (App Router; read node_modules/next/dist/docs/ first, because its APIs differ
from older versions), React 19, TypeScript, Tailwind CSS 4, Bun, Drizzle ORM with Neon Postgres
(node-postgres, pooled URL), Better Auth (email/password, drizzle adapter, database rate-limit
storage), Neon Realtime (@neon/realtime, @neon/realtime-react) for live updates, web-push with
a service worker for notifications, and a PWA manifest.

Pages: /sign-in, /sign-up and /dashboard (the chat). proxy.ts redirects signed-out users to
/sign-in and answers JSON 401 for /api/*.

Features:
- Groups: create, browse ("Discover"), join and leave. The sidebar shows each group's last
  message and its time.
- Live messages: seal a Neon Realtime live query on the server (check membership; the SQL joins
  chat_group_member with the user id as a bound parameter and never uses now()), return it from
  POST /api/chat/live, and subscribe in the browser with useLiveQuery. Renew seals through the
  same route. If Realtime is missing, errors, or isn't live within 10 s, poll every 3 s with
  updated_at as the cursor. Correct for server and browser clock drift: seal on Postgres time,
  and convert expiresAt to the browser's clock.
- Typing indicator: POST /api/chat/typing at most every 3 s while typing, and false when the
  box is cleared, on group switch and on pagehide. Use a chat_typing table (primary key
  group_id + user_id) and a second live query; the browser hides rows older than 6 s, judged
  on Neon's clock.
- Edit own messages: keep previous versions in chat_message_edit and show "Edited"; clicking
  it opens a dialog listing every version.
- Unsend own messages: a soft delete (empty the body, set deleted_at, delete its history),
  shown as "You unsent a message" / "{name} unsent a message".
- Reactions (👍 ❤️ 😂 😜 😮 🙏, one per person) stored on the message row; the author gets a
  push notification and their chat list shows "Kai reacted ❤️ to …".
- Push notifications for new messages to the other members who turned on the bell, sent
  with after().
- Rate limits stored in a rate_limit table (an atomic upsert timed by Postgres): sign-in per IP
  and per email, sign-up per IP, and every chat and push action per user. Return
  code "RATE_LIMITED" with retryAfterMs from actions, and 429 with Retry-After from routes.

Architecture: page or hook → server action → service → use case → database.
- Actions in lib/domain/actions/<table>.actions.ts run inline: Authentication → Authorization
  (role permissions) → rate limit → work → Accounting (a structured log line). No shared wrapper.
- Services in lib/domain/services, one-operation use cases in lib/domain/usecases/<table>/,
  and types in lib/entities.
- Atomic-design components (atoms, molecules, organisms), each with a co-located *.hooks.ts.
  Reuse or extend components instead of duplicating them: an Icon atom for all icons, Notice
  for errors, EmptyState for empty screens, Button for every button.
- Render times through a TimeText atom (formatted only in the browser) to avoid hydration
  mismatches.
- Follow the React-compiler lint rules: no synchronous setState in effects, and no ref reads
  or Date.now() during render.

Design: minimal and modern three-column layout (chats 320px, conversation, details 320px) with
1px hairline dividers and 64px headers. Plus Jakarta Sans for headings, DM Sans for text. White
chat canvas, #F8F9FA side columns, #18181B bubbles for your messages, #F2F4F7 for others,
teal #0F766E accent, rose #E11D48 for destructive actions. Below 1280px the details become a
slide-over; below 1024px the chat list becomes a drawer opened from a ☰ button.

Finish with drizzle migrations, an example.env with blank placeholders (never commit .env),
a README, `bunx tsc --noEmit`, `bun run lint`, `bun run build`, and a browser test with two
test accounts covering live messages, typing, edit, history and unsend.
```
