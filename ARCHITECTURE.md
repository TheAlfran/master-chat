# Project architecture

This document describes how **master-chat** is structured: runtime stack, dependencies, the Next.js App Router and `components` layout (frontend), and the domain-oriented layout under `lib` plus persistence (`database/`) used by server code.

**Representative code samples** for each layer appear in [Full code samples by folder](#full-code-samples-by-folder).

---

## Table of contents

- [Stack](#stack)
- [Dependencies](#dependencies)
  - [Runtime](#runtime-dependencies)
  - [Development](#development-devdependencies)
  - [Package scripts (database)](#package-scripts-database)
- [Repository layout (high level)](#repository-layout-high-level)
- [Domain layer — request flow](#domain-layer--request-flow)
  - [Reads vs writes](#reads-vs-writes)
  - [`lib/domain/actions/` — server actions (AAA)](#libdomainactions--server-actions-aaa)
  - [AAA in actions (inline template)](#aaa-in-actions-inline-template)
  - [`lib/domain/services/` — orchestration](#libdomainservices--orchestration)
  - [`lib/domain/usecases/` — one operation per file](#libdomainusecases--one-operation-per-file)
  - [`lib/entities/` — shared types](#libentities--shared-types)
- [Auth](#auth)
  - [Better Auth (`auth.ts`)](#better-auth-authts)
  - [Environment](#environment)
  - [Route protection (`proxy.ts`)](#route-protection-proxyts)
  - [Auth UI](#auth-ui)
- [Next.js frontend structure (`app/` + `components/`)](#nextjs-frontend-structure-app--components)
  - [`app/` — App Router](#app--app-router)
  - [`components/` — Atomic design](#components--atomic-design)
  - [Reusable components rule](#reusable-components-rule)
  - [Actions vs UI hooks](#actions-vs-ui-hooks)
  - [Conventions](#conventions)
- [Group chat](#group-chat)
- [Design system](#design-system)
- [Local development — Neon Postgres](#local-development--neon-postgres)
- [Workflows — per `table_name`](#workflows--per-table_name)
  - [End-to-end overview](#end-to-end-overview)
  - [1. Add a new table (server data)](#1-add-a-new-table-server-data)
  - [2. Add UI for a table](#2-add-ui-for-a-table)
  - [3. Add a page for a table](#3-add-a-page-for-a-table)
  - [4. HTTP API route (optional)](#4-http-api-route-optional)
  - [Quick reference checklist](#quick-reference-checklist)
- [Full code samples by folder](#full-code-samples-by-folder)
- [Cross-cutting concerns](#cross-cutting-concerns)
- [Version reference](#version-reference)

---

## Stack

| Layer | Technology | Notes |
|--------|------------|--------|
| Framework | **Next.js 16** (`16.2.4`) | App Router; RSC by default; Cache Components via `"use cache"` in use cases |
| UI | **React 19** (`19.2.4`) | Client components opt in with `"use client"` |
| Language | **TypeScript 5** | Strict typing; path alias `@/` (see `tsconfig.json`) |
| Styling | **Tailwind CSS 4** | PostCSS via `@tailwindcss/postcss` |
| Auth | **Better Auth** (`^1.6.23`) | Server-side only via `auth.api.*` in use cases; Drizzle adapter |
| Database access | **Drizzle ORM** (`0.45.2`) | Schema in `database/schema.ts`; PostgreSQL dialect |
| DB driver | **pg** (`8.23.1`) → Neon Postgres | Connection pool in `database/index.ts` |
| Env | **dotenv** (`^17.4.2`) | Loaded in `database/index.ts` for local credentials |
| UI fonts | **Plus Jakarta Sans** 500–700 (headings, titles, avatars) + **DM Sans** (body, messages) | Loaded in `app/layout.tsx`; tokens in `app/globals.css` |
| UI theme | Design tokens + user themes | Default light palette and per-part themes — see [Design system](#design-system) |
| Linting | **ESLint 9** + **eslint-config-next** (`16.2.4`) | Aligned with Next.js major version |
| Package manager | **Bun** | `bun.lock`; run scripts with `bun run <script>` |

---

## Dependencies

### Runtime (`dependencies`)

| Package | Version (range) | Role in this project |
|---------|-----------------|----------------------|
| `next` | `16.2.4` | Application framework, routing, RSC, Cache Components |
| `react` | `19.2.4` | UI runtime |
| `react-dom` | `19.2.4` | DOM rendering |
| `better-auth` | `^1.6.23` | Email/password auth; session cookies via `nextCookies()` plugin |
| `drizzle-orm` | `^0.45.2` | Type-safe SQL / schema; used in use cases |
| `pg` | `^8.23.1` | Postgres (Neon) connection pool for Drizzle |
| `dotenv` | `^17.4.2` | Loads `DATABASE_URL` (and similar) for DB bootstrap |
| `web-push` | `^3.6.7` | Web Push API for PWA notifications (optional) |

### Development (`devDependencies`)

| Package | Version (range) | Role |
|---------|-----------------|------|
| `typescript` | `^5` | Type checking |
| `@types/node` | `^20.19.43` | Node.js types |
| `@types/react` | `^19` | React types |
| `@types/react-dom` | `^19` | React DOM types |
| `tailwindcss` | `^4` | Utility-first CSS |
| `@tailwindcss/postcss` | `^4` | Tailwind PostCSS integration |
| `eslint` | `^9` | Lint runner |
| `eslint-config-next` | `16.2.4` | Next.js ESLint preset |
| `drizzle-kit` | `^0.31.10` | Migrations / Drizzle CLI (`drizzle.config.ts`) |

### Package scripts (database)

Run with `bun run <script>` (e.g. `bun run db:migrate`).

| Script | Command | Purpose |
|--------|---------|---------|
| `db:generate` | `drizzle-kit generate` | Generate migration SQL from schema changes |
| `db:migrate` | `npx tsx scripts/migrate.mts` | Run migrations programmatically (shows errors clearly) |
| `db:push` | `drizzle-kit push` | Push schema directly (dev only) |
| `db:studio` | `drizzle-kit studio` | Open Drizzle Studio |

---

## Repository layout (high level)

```
master-chat/
├── app/                    # Next.js App Router: pages, layout, global styles
├── components/             # UI: atomic design (atoms → molecules → organisms)
├── lib/
│   ├── domain/
│   │   ├── actions/        # Server Actions — reads + writes with inline AAA ("use server")
│   │   ├── services/       # Orchestration — reads + write delegation
│   │   └── usecases/       # Single-purpose DB / auth operations
│   └── entities/           # Domain types inferred from schema
├── database/               # Drizzle client + schema
├── public/
│   ├── icon.svg            # PWA icon
│   └── sw.js               # Service worker (new-message notifications)
├── auth.ts                 # Better Auth config (Drizzle adapter + nextCookies)
├── proxy.ts                # Route protection (session guard)
├── scripts/
│   └── migrate.mts         # Programmatic migration runner
├── drizzle/                # Generated migration SQL
├── drizzle.config.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

**There are no controllers.** Pages and hooks import **actions** (gated reads + writes). **Services** are called from actions. **Proxy** and auth UI use **services** for session checks only.

---

## Domain layer — request flow

### Reads vs writes

Both **reads** and **writes** enter through **actions** with the same inline AAA template. Actions call **services**, which call **use cases**.

```mermaid
flowchart TB
  subgraph entry ["ENTRY"]
    Page["app/**/page.tsx"]
    Form["Server form<br/>action={...Action}"]
    Hook["Client hook<br/>handleDelete()"]
  end

  subgraph domain ["DOMAIN"]
    Actions["lib/domain/actions/*.actions.ts<br/>AAA: auth → hasPermission → logAction"]
    Service["lib/domain/services/*.service.ts"]
    UseCase["lib/domain/usecases/**"]
    DB[("database/")]
  end

  Page --> Actions
  Form --> Actions
  Hook --> Actions
  Actions --> Service --> UseCase --> DB
```

| Call type | Entry point | Action | Service | Example |
|-----------|-------------|--------|---------|---------|
| **Read** (gated) | Page / UI hook | AAA + service | use case | `listGroupsAction()` in `app/dashboard/page.tsx` |
| **Write** | Form / UI hook | AAA + service | use case | `sendMessageAction` → `sendMessage()` |

Pages check `{ ok: false }` from read actions and redirect to sign-in. Mutations use `redirect()` with `?error=` query params.

### `lib/domain/actions/` — server actions (AAA)

- Files are marked `"use server"`.
- Every **protected** action follows the same **AAA inline template** inside a `try/catch`:
  1. **Authentication** — `const userSession = await auth()` from `auth.service.ts`
  2. **Authorization** — `hasPermission(userSession.user.role, USER_PERMISSION.…)` from `users.type.ts`
  3. **Accounting** — `logAction(...)` on success and failure via `log_action.usecase.ts`
- Parse `FormData`, call the matching **service** function, handle `redirect()` / `{ ok: false, error }`.
- Imported directly by pages, server forms, or UI hooks.
- **No route-level `app/**/actions.ts`** — actions live in `lib/domain/actions/<table>.actions.ts`.
- **Auth actions** (`signInAction`, etc.) skip AAA — the user is not signed in yet.

**Action template (copy into every protected action):**

```ts
export async function getUsersAction(): Promise<UserResult<UserSelect[]>> {
  const action = "users:list";

  try {
    // 1. Authentication
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: "Authentication required." };
    }

    // 2. Authorization
    if (!hasPermission(userSession.user.role, USER_PERMISSION.USERS_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: "You are not authorized for this action." };
    }

    const users = await getUsers();

    // 3. Accounting
    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role });

    return { ok: true, data: users };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error.";
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}
```

**Role permissions** — defined in `lib/entities/users.type.ts`:

| Role | Permissions |
|------|-------------|
| `owner`, `admin` | `users:read`, `users:delete` |
| `tech`, `sales`, `dev`, `qa`, `po`, `pm`, `finance` | `users:read` |

```ts
export const USER_ROLE = {
  OWNER: "owner",
  ADMIN: "admin",
  TECH: "tech",
  SALES: "sales",
  USER: "user",
  QA: "qa",
  PO: "po",
  PM: "pm",
  FINANCE: "finance",
} as const;
```

### AAA in actions (inline template)

No shared AAA module — each action file repeats the template above so the flow stays visible.

```mermaid
flowchart LR
  Action["users.actions.ts"] --> AuthN["1. auth()"]
  AuthN --> AuthZ["2. hasPermission(role)"]
  AuthZ --> Run["service → usecase"]
  Run --> Acct["3. logAction()"]
```

| Step | Code | Purpose |
|------|------|---------|
| **Authentication** | `await auth()` | Session + role; `null` or `expired` → error |
| **Authorization** | `hasPermission(role, permission)` | Role must allow the action |
| **Accounting** | `await logAction({...})` | Audit log on every outcome |

| File | Exports |
|------|---------|
| `auth.actions.ts` | `signInAction`, `signUpAction`, `signOutAction` |
| `users.actions.ts` | `getUsersAction`, `getUsersWithUserRoleAction`, `deleteUserAction` |
| `chat.actions.ts` | `listGroupsAction`, `createGroupAction`, `joinGroupAction`, `leaveGroupAction`, `listMessagesAction`, `sendMessageAction` |
| `push.actions.ts` | `subscribePushAction`, `unsubscribePushAction` |

### `lib/domain/services/` — orchestration

- Compose use cases; no `"use server"`.
- **Actions import services** for both reads and writes.
- **Auth UI and proxy** import services for session checks (`getSession`, `getSessionFromHeaders`).
- **`auth()`** loads session + DB role for AAA in actions.

| File | Used by | Exports |
|------|---------|---------|
| `auth.service.ts` | actions, proxy, auth UI | `getSession`, `getSessionFromHeaders`, `auth`, `signIn`, `signUp`, `signOut` |
| `users.service.ts` | `users.actions.ts` | `getUsers`, `getUsersWithUserRole`, `deleteUser` |
| `chat.service.ts` | `chat.actions.ts` | `getGroups`, `createGroup`, `joinGroup`, `leaveGroup`, `getMessages`, `sendMessage` |
| `push.service.ts` | `push.actions.ts`, `chat.actions.ts` | `subscribe`, `unsubscribe`, `notifyGroup` |

### `lib/domain/usecases/` — one operation per file

- DB access via `@/database` and `@/database/schema`.
- Auth use cases call `auth.api.*` from `@/auth` (Better Auth).
- Folder = the table the query starts from (`chat_group/`, `chat_group_member/`, `chat_message/`, `push_subscription/`, `user_presence/`, `users/`).
- Rarely-changing reads may use `"use cache"`, `cacheLife`, `cacheTag`. Chat reads are live (Neon Realtime, or polling) and are not cached.
- Writes call `updateTag("<table>")` after mutations.

### `lib/entities/` — shared types

| File | Contents |
|------|----------|
| `users.type.ts` | `UserSelect`, `UserInsert`, `USER_ROLE`, `USER_PERMISSION`, `ROLE_PERMISSIONS`, `hasPermission()`, `UserResult` |
| `auth.type.ts` | `AuthUser`, `AuthSession`, `ActionSession`, `ActionLogEntry`, `AuthResult`, sign-in/up inputs |
| `chat.type.ts` | `ChatGroupSummary`, `ChatMessageView`, `ChatResult`, `CHAT_LIMITS` |
| `push.type.ts` | `PushSubscriptionInput`, `PushPayload`, `PushResult` |

Types are inferred from Drizzle exports where applicable. Permission checks live in entity files, not in actions.

---

## Auth

### Better Auth (`auth.ts`)

- Drizzle adapter wired to `database/schema.ts` (`user`, `session`, `account`, `verification`).
- Email/password enabled.
- `nextCookies()` plugin sets session cookies on the server.

### Environment

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Neon pooled Postgres connection string (`sslmode=verify-full`) |
| `BETTER_AUTH_SECRET` | Signing secret |
| `BETTER_AUTH_URL` | Base URL (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | PWA push — public VAPID key |
| `VAPID_PRIVATE_KEY` | PWA push — private VAPID key |
| `VAPID_SUBJECT` | PWA push — mailto contact (e.g. `mailto:admin@example.com`) |
| `NEON_REALTIME_URL` | Neon Realtime endpoint for live messages (optional; polling without it) |
| `NEON_REALTIME_SECRET` | Server-only secret that seals live queries |

### Route protection (`proxy.ts`)

- Reads session via `getSessionFromHeaders()` from `auth.service`.
- **Auth paths** (redirect to `/dashboard` when already signed in): `/sign-in`, `/sign-up`.
- **Public paths** (no sign-in required): `/sign-in`, `/sign-up`.
- Unauthenticated **page loads** (GET/HEAD) on protected routes → redirect to `/sign-in?callbackURL=...`. Other methods are never redirected: Server Actions POST to the page URL, and a redirect makes the browser replay the POST on `/sign-in`, which fails ("failed to forward action response"). Actions check the session themselves and return `code: "UNAUTHENTICATED"`; `useChatApp` then sends the user to sign-in.
- `next.config.ts` redirects `/` → `/dashboard` (and the old `/landing`, `/users` routes).

### Auth UI

| Route | Component | Pattern |
|-------|-----------|---------|
| `/sign-in` | `SignInForm` | Server form → `signInAction` |
| `/sign-up` | `SignUpForm` | Server form → `signUpAction` |
| `/dashboard` | `ChatSidebar` footer | `signOutAction` form |

No client-side auth SDK. Sign-in/up/out goes through `auth.actions.ts`; `callbackURL` is limited to same-site paths. Protected domain actions use `auth()` from `auth.service.ts`, which loads session + DB role into `ActionSession`.

**Accounting:** `logAction()` in `lib/domain/usecases/auth/log_action.usecase.ts` logs every action outcome (currently `console.info`; swap for DB/observability later).

---

## Next.js frontend structure (`app/` + `components/`)

### `app/` — App Router

| Path | Responsibility |
|------|----------------|
| `app/layout.tsx` | Root layout: Plus Jakarta Sans + DM Sans (`font-display` / `font-body`), `globals.css`, `ThemeScript` |
| `app/dashboard/page.tsx` | Group chat — Suspense → session + `listGroupsAction()` → `ChatApp` |
| `app/api/chat/live/route.ts` | POST `{ groupId, kind: messages \| typing }` → `liveQueryAction` → sealed live query (no-store); seals and renews Realtime subscriptions |
| `app/api/chat/typing/route.ts` | POST `{ groupId, typing }` → `typingAction`; a route so frequent pings never queue behind a send |
| `app/sign-in/page.tsx` | Suspense wrapper → `SignInForm` organism |
| `app/sign-up/page.tsx` | Suspense wrapper → `SignUpForm` organism |
| `app/manifest.ts` | PWA manifest (`start_url: /dashboard`) |
| `app/globals.css` | Design tokens (surface, primary, secondary) + small utilities |

**Pattern:** Server Components call **actions** for gated data. Interactive UI lives in client components under `components/`. Mutations go through **actions** (server) or **UI hooks** (client handlers that call actions). Auth forms and proxy use **services** for session checks.

### `components/` — Atomic design

Brad Frost–style layers. Each component folder holds the component and, when it has logic or style helpers, a co-located `<camelCase>.hooks.ts`:

```
components/molecules/MessageComposer/
  MessageComposer.tsx
  messageComposer.hooks.ts
```

**Naming:** `<camelCaseComponentName>.hooks.ts` in the **same folder** as the component. Only real React hooks start with `use…`; plain style helpers are `get…Styles()` so they can be called anywhere, including async Server Components.

| Layer | Component | Use it for |
|-------|-----------|------------|
| Atom | `Button` (`variant`: primary · secondary · ghost · ghost-danger (rose on hover: unsend) · danger-soft (always rose: Leave group) · danger (solid rose confirm) · success · link; `size`: xs · sm · md · icon · icon-sm · square (36px `rounded-xl`) · square-sm (32px `rounded-lg`) · square-xs (24px `rounded-md`) · send (32px `rounded-xl`) · fab (56px round, shadow: floating action); `block`). Pick a variant/size instead of overriding colours or radius with `className` (conflicting utilities don't reliably win) | Every clickable action. `link` + `xs` for small text actions ("Edited"). `getButtonStyles()` styles links as buttons |
| Atom | `Input` / `getInputStyles()` (`variant`: default · pill) | Every text field; `pill` is the rounded grey field of the chat-list search |
| Atom | `Label` | Field labels |
| Atom | `Avatar` (`name`, `size`: 2xs 16 · xs 28 · sm 32 · md 40 · lg 56 · xl 96, `shape`: circle for people · squircle for groups) | Initials in Plus Jakarta Sans, stable colour per name |
| Atom | `Icon` (`name`) | All icons. Add new shapes to its `paths` map; no inline SVGs elsewhere |
| Atom | `Logo` (`withText`) | Brand mark |
| Atom | `TimeText` (`iso`, `format`: clock · relative · message · month) | Every displayed time. Renders in the viewer's locale/time zone after hydration; never call `lib/utils/format-time` in render |
| Molecule | `LabelInput` | Label + input pair in forms |
| Molecule | `Notice` (`tone`: error · info) | Inline errors and hints |
| Molecule | `AccountActions` | Theme (opens `ThemePicker`), `NotificationToggle`, sign out: sidebar footer from lg, your own profile's "Settings" below lg |
| Molecule | `ActiveContacts` (`contacts`, `onOpenProfile`) | Horizontally scrolling people you share a group with (most recently active first): green dot when online (seen in the last minute), else a "5m" / "2h" / "3d" / "1w" pill (`presenceLabel`); tap opens the profile. Hidden when empty |
| Molecule | `SearchInput` (`value`, `onChange`, `placeholder`, `label`, `maxLength`, `variant`: default · pill) | Search field with a leading magnifier (chat list, search in conversation) |
| Molecule | `EmptyState` (`icon`, `title`, `description`, `action`) | Empty lists and placeholder screens |
| Molecule | `GroupListItem` (`reserveActions`) | Group row: squircle avatar, name + muted bell, time top-right, last message, or "Kai reacted ❤️ to “…”" when someone reacted to your message after it (`showsReaction`). Active card is white with a hairline border; unread chats (`unreadCount`, hidden on the open chat) get a bold name and preview, a teal time and a count badge (grey when muted, "99+" cap); flat full-width row (the list draws hairline dividers on phones; from lg rows are spaced, no lines), hovered rows and (from lg) the open chat get a rounded tint |
| Molecule | `GroupActionsMenu` (`group`, `onAction`) | ••• trigger at the card's top-right (`right-2 top-2`), menu at `right-2 top-9 w-48`; place it next to `GroupListItem reserveActions` in a `relative group/row` wrapper. From lg the time cross-fades into ••• on hover/focus/open; below lg ••• is always shown and the time moves left |
| Molecule | `GroupSettingsDialog` (`groupName`, `kind`, `onConfirm`, `onCancel`) | Confirm modal for a `GroupActionsMenu` choice; for mute it also asks how long |
| Atom | `ThemeScript` | Inline script in the root layout that applies the saved theme before first paint (runnable only in server HTML, so React doesn't warn) and re-applies it after dev remounts |
| Molecule | `ThemePicker` (`onClose`) | Theme modal: ready-made themes plus a native color picker per part; previews live and saves per browser |
| Molecule | `Modal` (`title`, `icon`, `onClose`, `footer`, `bare`, `fullScreenMobile`) | Base modal on the native `<dialog>`; render to open, unmount to close. `bare` drops the title bar and padding (title kept for screen readers); `fullScreenMobile` fills the screen below sm. Use it for every modal |
| Molecule | `DropdownMenu` (`label`, `className` for position) + `DropdownItem` (`icon`, `label`, `danger`, `onClick`) (`components/molecules/Dropdown/Dropdown.tsx`) | Popup menu panel and its rows; used by `GroupActionsMenu` and `MessageActionsMenu` |
| Molecule | `MessageActionsMenu` (`onEdit`, `onUnsend`, `align`) | ••• beside your own message with Edit and Unsend (rose); opens upward |
| Hook | `useDropdown` (`components/molecules/Dropdown/dropdown.hooks.ts`) | Open/close state for popup menus: closes on pick, Escape, or focus leaving. Used by the reaction picker and `GroupActionsMenu` |
| Molecule | `MessageBubble` (`onEdit`, `onUnsend`, `onShowHistory`, `editing`, `myReaction`, `onReact`, `seenBy`, `status`: sending · sent · delivered, `lastInRun`, `onOpenProfile`) | One chat message: unsent placeholder, "Edited" link, reactions, "Seen" avatars, status line, actions on hover/focus (always shown on touch). Time: tooltip on hover with a mouse; tap shows it above the message on touch screens |
| Molecule | `ReactionPicker` (`mine`, `onPick`, `align`), `ReactionPills` (`reactions`, `mine`, `onToggle`) in `MessageReactions/` | Smiley button with the six reactions; counted pills under a message (yours highlighted, click to toggle) |
| Molecule | `MessageComposer` (`mode`: send · edit, `initialValue`, `onCancel`, `onTyping`) | Auto-growing message box (Enter sends, Esc cancels an edit). Clears on send and restores the text if `onSend` resolves false. Remount with a new `key` to reset |
| Molecule | `TypingIndicator` (`users`) | "Maya is typing" with animated dots; keeps its height when empty |
| Molecule | `SeenBy` (`users`, `max` = 5) | Read receipt: tiny overlapping avatars, the rest collapsed into "+N"; full list in the label/tooltip |
| Molecule | `MessageHistoryDialog` (`versions`, `error`, `onClose`) | `Modal` with every version of an edited message |
| Molecule | `CreateGroupDialog` (`onCreate`, `onClose`) | "New group" modal (opened by + in the sidebar header) |
| Molecule | `NotificationToggle` | Bell button for push notifications |
| Organism | `AuthShell`, `SignInForm`, `SignUpForm` | Auth screens: split layout, dark brand panel (glow, grid, chat preview, tagline) from lg, form column on the right; logo-on-top single column below lg |
| Organism | `ChatApp` | Three-column shell: sidebar 320px (static from lg; below that a full-screen chat list that takes turns with the thread, like Messenger) · chat `flex-1` · details 320px (static from xl, right drawer below; full screen below sm). Headers align at `h-16` with hairline borders |
| Organism | `ChatSidebar` (`contacts`, `onOpenProfile`) | "Chats" header with a round compose button (phones: large title, your avatar top right (opens your profile, where `AccountActions` live on phones), a floating round compose button bottom right, and no footer), the `ActiveContacts` strip, a "Search chats" box filtering every section by name, "Your groups" with an inline "Archived (N)" toggle, Discover, user footer (your name opens your profile; theme, notifications, sign out) |
| Organism | `ChatThread` (`onOpenSidebar`) | Header (back arrow to the chat list below lg, squircle avatar, "N members · Muted", details toggle), clustered message stream, composer |
| Organism | `ChatInfoPanel` (`group`, `currentUserId`, `onJumpTo`, `onLeave`, `onClose`, `onOpenProfile`) | "Group details" (back arrow on phones, × from sm): centered squircle avatar, search in conversation (a result scrolls to its message and rings it), members (each opens their profile), and a footer "Leave group" with inline Cancel / Leave confirmation |
| Organism | `ProfileDialog` (`userId`, `onClose`, `onOpenGroup`) | Profile in a bare `Modal` (full screen with a back arrow on phones): gradient cover, xl avatar, "You" pill and email on your own profile only, stat cards (groups, member since), groups in common as cards that open the chat, and on your own profile below lg a "Settings" card with `AccountActions`. Opened from the sidebar footer, member rows and message author name/avatar via `useChatApp().openProfile` |

### Reusable components rule

1. **Look before you build.** Check the table above (and `components/`) before writing UI. If a component already does the job, use it.
2. **Extend, don't duplicate.** If an existing component is close but needs a change, add a prop or variant to it and keep existing call sites working. Do not copy it into a new component or restyle it inline.
3. **Promote repeats.** If the same markup appears twice, extract it into an atom or molecule and replace both copies.
4. **Keep this table current** when adding or changing a reusable component.

### Actions vs UI hooks

| Concern | Location | Role |
|---------|----------|------|
| **Server mutations** | `lib/domain/actions/*.actions.ts` | `"use server"`; inline AAA |
| **UI state + handlers** | `<component>.hooks.ts` next to the component | e.g. `useChatApp` subscribes/polls and calls chat actions |

**Server forms** (auth): field configs in organism hooks → render `LabelInput` molecules → `action={signInAction}` on `<form>`.

### Conventions

- **Client boundaries:** Only components with state, effects or event handlers use `"use client"`.
- **Data from server:** Pages pass serializable props into organisms.
- **Imports:** UI types from `@/lib/entities/...`. UI must **not** import `database/` or use cases directly.
- **Forms:** Use `LabelInput` + `Button`. Field definitions live in organism hooks (`signInForm.hooks.ts` exports `fields: LabelInputField[]`).

---

## Group chat

### Data model (`database/schema.ts`)

| Table | Purpose |
|-------|---------|
| `chat_group` | Group name and creator |
| `chat_group_member` | Membership (`group_id` + `user_id` primary key), plus per-member `archived_at` and `muted_until` (year 9999 = until unmuted) |
| `user_presence` | `user_id` primary key + `last_seen_at`, refreshed by `listContactsAction` every 15 s while the app is visible; under a minute old counts as online |
| `chat_message` | Messages, indexed by `(group_id, created_at)` and `(group_id, updated_at)`. `edited_at`, `deleted_at` (unsent: body emptied), `updated_at` (polling cursor), `reactions` (jsonb `{ userId: reaction }`, one per person) |
| `chat_message_edit` | Previous versions of edited messages (`body`, `written_at`); deleted when the message is unsent |
| `chat_typing` | One row per (group, user) refreshed while typing; rows older than 6 s count as stopped |
| `push_subscription` | One row per browser that turned on notifications |

### Flow

```
ChatApp → useChatApp (chatApp.hooks.ts) → chat.actions.ts (AAA) → chat.service.ts → usecases/chat_* → Neon
```

| Action | What it does |
|--------|--------------|
| `listGroupsAction` | All groups with member count, your membership and the latest message |
| `createGroupAction` | Creates a group and adds you as a member (one transaction) |
| `joinGroupAction` / `leaveGroupAction` | Membership |
| `archiveGroupAction(groupId, archived)` | Archive/unarchive for the caller only. A message newer than `archived_at` brings the chat back (computed in `listGroups`, no extra write) |
| `muteGroupAction(groupId, option)` | `MUTE_OPTIONS` key or `"unmute"`; muted members get no push (`listUnmutedMemberIds`) |
| `listMessagesAction(groupId, after?)` | Latest page (`CHAT_LIMITS.MESSAGE_PAGE` = 30), or only those created/edited/unsent since `after` (`updated_at`) |
| `listOlderMessagesAction(groupId, beforeId)` | Infinite scroll: the 30 messages before `beforeId`, keyset on (`created_at`, `id`) so new messages don't shift pages; returns `{ messages, hasMore }`. The live query covers only the latest page; `applyLiveRows` keeps older pages above it (edits to those show after a reload) |
| `sendMessageAction` | Saves a message, then pushes to other members via `after()` |
| `editMessageAction(messageId, body)` | Author only, not unsent; old text saved to `chat_message_edit` |
| `unsendMessageAction(messageId)` | Author only; empties the body and reactions, sets `deleted_at`, deletes its history |
| `reactMessageAction(messageId, reaction)` | Any member; toggles their reaction (`REACTIONS` key: like 👍, heart ❤️, haha 😂, silly 😜, wow 😮, pray 🙏; other stored keys are ignored when read). Records `last_reacted_by`/`last_reacted_at` on the message and pushes "Kai reacted ❤️ to your message" to the author (unless they muted the group; removing a reaction sends nothing) in one atomic update; same again removes it |
| `messageHistoryAction(messageId)` | Every version (oldest first) for members of the group |
| `listMembersAction(groupId)` | Members of a group (members only), by name |
| `searchMessagesAction(groupId, query)` | Case-insensitive text search (2–100 chars, newest 30, unsent excluded); the query text is not logged |
| `typingAction(groupId, typing)` | Upsert/delete the caller's `chat_typing` row (sending a message also clears it) |
| `liveQueryAction(groupId, kind)` | Seals the live `messages` or `typing` query for a member (null when Realtime isn't configured) |

Permissions `chat:read` / `chat:write` (in `users.type.ts`) are granted to every role. Reading or sending requires membership; the service checks it.

**Live updates (Neon Realtime):** the open group's messages arrive over a live query instead of polling.

1. `useChatApp` POSTs `{ groupId, kind }` to `app/api/chat/live` for both `messages` and `typing` → `liveQueryAction` (AAA) → `sealLive()` checks membership and seals `liveMessagesQuery` / `liveTypingQuery`.
2. `LiveQuery` (in `components/organisms/ChatApp/`) subscribes with `useLiveQuery` inside `RealtimeRoot`; each messages result replaces the thread (newest 100 incl. edits/unsends, plus messages this tab just sent that haven't arrived yet).

**Typing:** the composer calls `notifyTyping` on change → `postTyping` (`liveSeal.ts`) at most every 3 s while there is text, `typing: false` when emptied, on group switch and on `pagehide`. Live queries can't use `now()`, so `useTypingUsers` hides rows older than 6 s using Neon's clock (`skewMs`). Typing needs Realtime; in polling mode there is no indicator.

**Edit / unsend / history:** own messages show edit and unsend buttons. Editing switches the composer to edit mode (the draft is kept in a hidden composer). "Edited" opens `MessageHistoryDialog`.
3. Sealed queries expire after ~60 s; `refreshQuery` renews them through the same route. Renewal is a Route Handler because Server Actions run one at a time.
4. The query joins through `chat_group_member`, so leaving a group cuts off its messages immediately. Ids are bound parameters — never interpolate.

**Fallback:** with no `NEON_REALTIME_URL`/`NEON_REALTIME_SECRET`, or a subscription that isn't live within 10 s or errors, the open group polls every 3 s (newest timestamp as cursor). The group list always polls every 15 s. Both pause while the tab is hidden.

**Setup:** enable Realtime on the branch (Neon Console → Realtime, or the Neon MCP `enable_realtime`), add every browser origin to its allowed origins (`http://localhost:3000`, your Vercel domain), and copy the URL and secret into `.env`. Enabling turns on logical replication for the whole project, permanently. The secret is server-only: never give it a `NEXT_PUBLIC_` prefix.

**Clock drift:** a sealed query is valid for 60 s from the clock that sealed it. `seal_live_query.usecase.ts` measures this server's drift against Postgres (every 10 min) and seals on Neon's clock; the route also returns Neon's time so the browser converts `expiresAt` to its own clock before scheduling renewals. A dev PC or visitor with a wrong clock therefore still gets live updates.

### Rate limiting

Protection against floods and spammers, outermost first:

| Layer | Where | Limits |
|-------|-------|--------|
| Platform | Vercel DDoS mitigation and Firewall (dashboard) | Distributed attacks; nothing in this repo |
| Flood shield (per IP, in memory) | `proxy.ts` → `checkFlood` in `flood-shield.service.ts` | 150 requests or 60 writes per 10 s, else 429 for 60 s; bodies over 64 KB get 413. Runs before the session lookup, so floods never reach the database. Per instance only |
| Better Auth (per IP) | `auth.ts` → `rateLimit` (database storage) | Direct `/api/auth/*` calls: sign-in 5/min, sign-up 5/10 min, others 100/min |
| App (per user, IP or email, in `rate_limit`) | `checkRateLimit(name, subject)` in `rate-limit.service.ts` → `usecases/rate_limit/hit_rate_limit.usecase.ts` | `RATE_LIMITS` in `lib/entities/rate-limit.type.ts` |
| Cooldown (repeat offenders) | `checkRateLimit` + `pause_subject.usecase.ts`, `COOLDOWN` | Going over a write limit (`strike: true`) is one strike per window; 5 strikes in 15 min pause that user or IP on every rate-limited action for 15 min |
| Duplicate messages | `sendMessage` → `has_recent_duplicate.usecase.ts` | The same text to the same group within 30 s is refused |

The Better Auth and app layers are stored in the `rate_limit` table, so they hold across Vercel instances.

App limits: sign-in 10/min per IP and 5 per 5 min per email; sign-up 5 per 10 min per IP; send 10 per 10 s; create group 10/hour; join/leave 20/min; list groups 30/min; list messages 60/min; older pages 30/min; live-query seals 60/min (messages + typing); edit 20/min; unsend 20/min; history 30/min; reactions 30/min; member list 30/min; search 30/min; archive/mute 30/min; typing pings 40/min; push (un)subscribe 10/min.

- Every chat and push action calls `checkRateLimit` right after Authorization and returns its result (`code: "RATE_LIMITED"`, message "Too many requests. Try again in N s.") — new actions should do the same.
- `signInAction`/`signUpAction` check limits themselves: server-side `auth.api.*` calls skip Better Auth's HTTP limiter.
- The counter is one atomic upsert timed by Postgres' clock, so concurrent requests can't race past it and a skewed server clock doesn't matter. `/api/chat/live` answers 429 when limited.
- The pause is read in the same query as the counter (`app:PAUSE:<subject>`), so it costs no extra round trip. Strikes are never counted per email, so nobody can get someone else's address paused.
- Per-IP limits (and the flood shield) trust `x-real-ip` / `x-forwarded-for`, which Vercel sets. Behind another host, make sure a proxy overwrites them.

### Push notifications

1. Generate VAPID keys: `bunx web-push generate-vapid-keys`, set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` in `.env`, restart the dev server.
2. The bell in the sidebar (`NotificationToggle`) subscribes this browser → `subscribePushAction` stores it in `push_subscription`.
3. `sendMessageAction` → `notifyGroup()` pushes to every other member's browsers; expired subscriptions (404/410) are deleted.
4. `public/sw.js` shows the notification unless that conversation is already focused, and opens `/dashboard?group=<id>` on click.

`localhost` counts as a secure origin, so push works in local dev without HTTPS.

---

## Design system

The UI is minimal: hairline dividers, clustered bubbles, a teal accent. The default theme is light; users can pick other themes (including dark ones) per browser.

| Concern | Implementation |
|---------|----------------|
| Palette | Default theme: canvas `#FFFFFF`, sidebar/details `#F8F9FA`, incoming `#F2F4F7` on `#18181B`, outgoing `#18181B` on white, accent teal `#0F766E`, destructive rose `#E11D48` (`--destructive`) — CSS vars in `app/globals.css` |
| Typography | Plus Jakarta Sans (headings, titles, avatars) + DM Sans (body); `TimeText` and counts use `tabular-nums`; labels in sentence case, never uppercase |
| Borders | 1px hairlines (`border-hairline`, zinc-200/80 on the default theme, derived per themed part) between columns, under the `h-16` headers, above footers |
| Radius | Group avatars and squircle buttons, cards, inputs, menus `rounded-xl`; people avatars, reaction chips, emoji picker, hover actions `rounded-full`; composer and modals `rounded-2xl`; bubbles `rounded-2xl` with the inner corner `rounded-*-md` by cluster position (`bubbleRadius` in `MessageBubble`) |
| Surfaces | Tonal layering inside each themed part (`data-part="sidebar" \| "chat" \| "details"`); no 1px borders |
| Buttons | Solid teal primary, `active:scale-[0.97]` |
| Messages | Own: `.bubble-own` gradient, right. Others: `.bubble-other`, left, with avatar |
| Themes | `ThemePicker` (palette button in the sidebar footer): presets in `lib/entities/theme.type.ts` or one color per part (accent, sidebar, chat, details, my/their bubbles). `lib/utils/theme.ts` derives readable text and shades (tested in `theme.test.ts`, run `bun test`) and writes CSS variables on `<html>`; saved in localStorage with those variables, and the `ThemeScript` atom (in `app/layout.tsx`) applies them before first paint. Each `[data-part]` re-maps the shared tokens (`--on-surface`, `--surface-container-*`, …) from its own background, so components inside need no theme code. New screens: put them inside a `data-part` and use the usual tokens |

`html { color-scheme: light; }` locks light mode in the browser.

---

## Local development — Neon Postgres

The database is **Neon** serverless Postgres; there is no Docker container. `database/index.ts` connects with a `pg` pool using `DATABASE_URL`.

```bash
bun run db:migrate
bun run dev
```

| Setting | Value |
|---------|-------|
| Driver | `pg` (node-postgres) via `drizzle-orm/node-postgres` |
| Connection string | Neon **pooled** URL (`-pooler` host, `sslmode=verify-full`) |
| Branching | One Neon branch per environment |

**Troubleshooting**

| Symptom | Fix |
|---------|-----|
| `Failed to get session` | `DATABASE_URL` missing/wrong, or migrations not applied |
| `relation "user" does not exist` | Run `bun run db:migrate` against that branch |
| Schema out of date | `bun run db:generate` then `bun run db:migrate` |

---

## Workflows — per `table_name`

Each database table gets its own vertical slice in `lib/`. Folder and file names match the **Drizzle table export** (e.g. `user` → `users.type.ts`, `users.service.ts`, `usecases/users/`). The **user** table (Better Auth) is the reference implementation.

**Placeholder:** `<table_name>` = table export in `database/schema.ts` (e.g. `user`, `session`).

### End-to-end overview

```mermaid
flowchart TB
  subgraph ui ["UI (components/)"]
    Atom["atoms/<Name>/"]
    Molecule["molecules/<Name>/"]
    Organism["organisms/<Name>/"]
    Atom --> Molecule --> Organism
  end

  subgraph app ["App Router (app/)"]
    Page["app/<route>/page.tsx"]
  end

  subgraph domain ["Domain (lib/)"]
    Actions["actions/<table>.actions.ts<br/>(AAA: reads + writes)"]
    Service["services/<table>.service.ts"]
    UseCase["usecases/<table>/"]
    Entity["entities/<table>.type.ts"]
    Actions --> Service --> UseCase
    Entity -.-> Service
    Entity -.-> UseCase
    Entity -.-> Actions
  end

  subgraph db ["Persistence"]
    Schema["database/schema.ts"]
    Client["database/index.ts"]
    Schema --> Client
  end

  Page -->|"reads + writes"| Actions
  Page -->|"props"| Organism
  Organism -->|"UI hooks → actions"| Actions
  UseCase --> Client
  Entity -->|"infer types"| Schema
```

### 1. Add a new table (server data)

```mermaid
flowchart LR
  A["1. database/schema.ts"] --> B["2. lib/entities/<table>.type.ts"]
  B --> C["3. lib/domain/usecases/<table>/<action>.usecase.ts"]
  C --> D["4. lib/domain/services/<table>.service.ts"]
  D --> E["5. lib/domain/actions/<table>.actions.ts<br/>(AAA: reads + writes)"]
  E --> F["6. app/<route>/page.tsx"]
```

| Step | Path | What to do |
|------|------|------------|
| 1 | `database/schema.ts` | Add table. Run `bun run db:generate` + `bun run db:migrate`. |
| 2 | `lib/entities/<table>.type.ts` | `$inferSelect`, `$inferInsert`, result types, constants. |
| 3 | `lib/domain/usecases/<table>/` | One file per operation. Reads: `"use cache"`. Writes: `updateTag`. |
| 4 | `lib/domain/services/<table>.service.ts` | Compose use cases. |
| 5 | `lib/domain/actions/<table>.actions.ts` | `"use server"` entry points with inline AAA (reads + writes). |
| 6 | Consumer | Page imports **actions** for gated reads; forms/hooks import **actions** for writes. |

**Example (`user` table):**

| Layer | Path |
|-------|------|
| Schema | `database/schema.ts` → `user`, `session`, `account`, `verification` |
| Entity | `lib/entities/users.type.ts` |
| Use cases | `get_users.usecase.ts`, `get_users_by_role.usecase.ts`, `delete_user.usecase.ts` |
| Service | `lib/domain/services/users.service.ts` |
| Actions | `lib/domain/actions/users.actions.ts` → `getUsersAction`, `getUsersWithUserRoleAction`, `deleteUserAction` |
| Pages | none (actions kept as the AAA reference) |

### 2. Add UI for a table

| Layer | Path pattern | Example |
|-------|--------------|---------|
| **Atom** | `components/atoms/<Name>/` | `Button/`, `Input/`, `Label/` |
| **Molecule** | `components/molecules/<Name>/` | `LabelInput/`, `MessageBubble/`, `Notice/` |
| **Organism** | `components/organisms/<Name>/` | `ChatThread/`, `SignInForm/` |

Follow the [reusable components rule](#reusable-components-rule): reuse or extend existing components before creating new ones.

Each folder: `<Name>.tsx` + `<camelCaseName>.hooks.ts` when it has logic or style helpers.

For **forms**: define `LabelInputField[]` in organism hooks; map to `<LabelInput />`; wire `action={...Action}` on `<form>`.

For **client mutations**: implement `handleX` in molecule/organism hooks; call the server action inside.

### 3. Add a page for a table

| Step | Action |
|------|--------|
| 1 | Create `app/<route>/page.tsx` (Server Component). |
| 2 | Import action from `@/lib/domain/actions/<table>.actions`. |
| 3 | `await` the action; handle `{ ok: false }` (redirect to sign-in). |
| 4 | Render organism with `result.data` as props. |
| 5 | Pass `error` from `searchParams` when mutation actions redirect with `?error=`. |

### 4. HTTP API route (optional)

Route handlers should import **actions** (AAA) or **services** (internal/unauthenticated). Never query `database` directly in `route.ts`.

### Quick reference checklist

| Step | Path |
|------|------|
| Define table | `database/schema.ts` |
| Types | `lib/entities/<table>.type.ts` |
| DB operations | `lib/domain/usecases/<table>/<action>.usecase.ts` |
| Orchestration | `lib/domain/services/<table>.service.ts` |
| Mutations | `lib/domain/actions/<table>.actions.ts` (AAA reads + writes) |
| Screen | `app/<route>/page.tsx` (gated reads via action) |
| Row/card UI | `components/molecules/<Name>/` |
| List/form UI | `components/organisms/<Name>/` |
| Shared controls | `components/atoms/<Name>/` |

---

## Full code samples by folder

Representative current sources. Static assets in `public/` are omitted.

### `components/atoms/Button/Button.tsx`

```tsx
import type { ButtonHTMLAttributes } from "react";
import { getButtonStyles, type ButtonSize, type ButtonVariant } from "./button.hooks";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the parent's width. */
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  block = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const classes = [getButtonStyles(variant, size), block ? "w-full" : "", className]
    .filter(Boolean)
    .join(" ");

  return <button type={type} className={classes} {...props} />;
}
```

### `components/molecules/LabelInput/LabelInput.tsx`

```tsx
import { Label } from "@/components/atoms/Label/Label";
import { Input } from "@/components/atoms/Input/Input";
import { getLabelInputStyles, type LabelInputField } from "./labelInput.hooks";

type LabelInputProps = LabelInputField;

export function LabelInput({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  required,
  minLength,
}: LabelInputProps) {
  const className = getLabelInputStyles();

  return (
    <label className={className} htmlFor={name}>
      <Label>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
      />
    </label>
  );
}
```

### `components/organisms/SignInForm/sign-in-form.tsx`

```tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/atoms/Button/Button";
import { LabelInput } from "@/components/molecules/LabelInput/LabelInput";
import { Notice } from "@/components/molecules/Notice/Notice";
import { AuthShell } from "@/components/organisms/AuthShell/AuthShell";
import { signInAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { getSignInFormState } from "./signInForm.hooks";

type SignInFormProps = {
  searchParams: Promise<{ error?: string; callbackURL?: string }>;
};

export async function SignInForm({ searchParams }: SignInFormProps) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.callbackURL || "/dashboard");
  }

  const { callbackURL, error, fields } = getSignInFormState(params);

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to continue to your groups."
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {error ? <Notice className="mb-5">{error}</Notice> : null}

      <form action={signInAction} className="space-y-4">
        <input type="hidden" name="callbackURL" value={callbackURL} />

        {fields.map((field) => (
          <LabelInput key={field.name} {...field} />
        ))}

        <Button type="submit" block className="mt-2">
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
```

### `lib/domain/actions/users.actions.ts` (excerpt)

```ts
"use server";

import { auth } from "@/lib/domain/services/auth.service";
import { getUsers } from "@/lib/domain/services/users.service";
import { logAction } from "@/lib/domain/usecases/auth/log_action.usecase";
import { hasPermission, USER_PERMISSION, type UserResult, type UserSelect } from "@/lib/entities/users.type";

export async function getUsersAction(): Promise<UserResult<UserSelect[]>> {
  const action = "users:list";
  const permission = USER_PERMISSION.USERS_READ;

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: "Authentication required." };
    }

    if (!hasPermission(userSession.user.role, permission)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: "You are not authorized for this action." };
    }

    const users = await getUsers();

    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role });
    return { ok: true, data: users };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error.";
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}

// deleteUserAction — same AAA template; uses redirect() instead of return. See full file.
```

### `lib/domain/services/users.service.ts`

```ts
import { getUsers as getUsersUseCase } from "../usecases/users/get_users.usecase";
import { getUsersByRole } from "../usecases/users/get_users_by_role.usecase";
import { deleteUser as deleteUserUseCase } from "../usecases/users/delete_user.usecase";
import { USER_ROLE, type DeleteUserInput, type UserResult, type UserSelect } from "@/lib/entities/users.type";

export async function getUsers(): Promise<UserSelect[]> {
  return getUsersUseCase();
}

export async function getUsersWithUserRole(): Promise<UserSelect[]> {
  return getUsersByRole(USER_ROLE.USER);
}

export async function deleteUser(input: DeleteUserInput): Promise<UserResult> {
  return deleteUserUseCase(input);
}
```

### `lib/domain/usecases/users/delete_user.usecase.ts`

```ts
import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { database } from "@/database";
import { user } from "@/database/schema";
import type { DeleteUserInput, UserResult } from "@/lib/entities/users.type";

export async function deleteUser(input: DeleteUserInput): Promise<UserResult> {
  try {
    await database.delete(user).where(eq(user.id, input.id));
    updateTag("users");
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to delete user." };
  }
}
```

### `lib/entities/users.type.ts`

```ts
import { user } from "@/database/schema";

export type UserSelect = typeof user.$inferSelect;
export type UserInsert = typeof user.$inferInsert;

export const USER_ROLE = {
  OWNER: "owner",
  ADMIN: "admin",
  TECH: "tech",
  SALES: "sales",
  USER: "user",
  QA: "qa",
  PO: "po",
  PM: "pm",
  FINANCE: "finance",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const USER_PERMISSION = {
  USERS_READ: "users:read",
  USERS_DELETE: "users:delete",
} as const;

export type UserPermission = (typeof USER_PERMISSION)[keyof typeof USER_PERMISSION];

export const ROLE_PERMISSIONS: Record<UserRole, UserPermission[]> = {
  [USER_ROLE.OWNER]: [USER_PERMISSION.USERS_READ, USER_PERMISSION.USERS_DELETE],
  [USER_ROLE.ADMIN]: [USER_PERMISSION.USERS_READ, USER_PERMISSION.USERS_DELETE],
  [USER_ROLE.TECH]: [USER_PERMISSION.USERS_READ],
  // ... other roles: USERS_READ only
};

export function hasPermission(role: UserRole, permission: UserPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export type UserResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type DeleteUserInput = { id: string };
```

### `database/index.ts`

```ts
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

export const database = drizzle(pool);
```

### `database/schema.ts` (Better Auth tables — excerpt)

```ts
export const user = pgTable("user", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: varchar("role", { length: 50 }).notNull().default("user"),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
});

// session, account, verification — see database/schema.ts
```

### `proxy.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromHeaders } from "@/lib/domain/services/auth.service";

const authPaths = ["/sign-in", "/sign-up"];
const publicPaths = ["/sign-in", "/sign-up"];

function matchesPath(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/auth")) return NextResponse.next();

  const session = await getSessionFromHeaders(request.headers);

  if (session && matchesPath(pathname, authPaths)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (!session && !matchesPath(pathname, publicPaths)) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackURL", pathname);
    return NextResponse.redirect(signInUrl);
  }
  return NextResponse.next();
}
```

### `package.json` (scripts + auth dependency)

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "npx tsx scripts/migrate.mts",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  },
  "dependencies": {
    "better-auth": "^1.6.23",
    "drizzle-orm": "^0.45.2",
    "pg": "^8.23.1",
    "next": "16.2.4",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "web-push": "^3.6.7"
  }
}
```

Run scripts with `bun run <script>` (e.g. `bun run dev`, `bun run db:migrate`).

---

## Cross-cutting concerns

- **Environment:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` required for auth and DB. PWA push requires VAPID keys.
- **Path alias:** `@/` maps to the project root.
- **Separation:** UI depends on **entity types** only. Data access stays in use cases. **Gated reads and writes** enter via actions (AAA). **Session checks** for proxy/auth UI use services directly.
- **AAA:** Authentication (`auth()`), Authorization (`hasPermission`), Accounting (`logAction`) — inline in each protected action. No shared wrapper module.
- **Hooks vs actions:** Server mutations and gated reads live in `lib/domain/actions/`. UI-side handlers live in co-located `<name>.hooks.ts` next to the component.
- **Caching:** Use cases use `"use cache"`, `cacheLife("hours")`, `cacheTag("users")`. Mutations call `updateTag("users")`.
- **No client auth SDK:** Forms and hooks invoke server actions; use cases call `auth.api.*`.
- **Suspense:** Auth pages wrap async organisms in `<Suspense>` for `searchParams` / session reads.
- **PWA:** Manifest at `app/manifest.ts` (`start_url: /dashboard`). Service worker at `/sw.js` shows new-message notifications.
- **Design:** Tokens in `globals.css`, themes in `lib/entities/theme.type.ts`. See [Design system](#design-system). Reuse components per the [reusable components rule](#reusable-components-rule).
- **Database:** Neon Postgres — `DATABASE_URL` is the branch's pooled connection string.

---

## Version reference

Versions match **`package.json`** at the time this document was written. Reconcile after upgrades.
