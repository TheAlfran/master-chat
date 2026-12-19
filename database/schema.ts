import {
  bigint,
  integer,
  pgTable,
  varchar,
  text,
  timestamp,
  boolean,
  index,
  jsonb,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";


export const user = pgTable("user", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: varchar("role", { length: 50 }).notNull().default("user"),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    expiresAt: timestamp("expires_at", { precision: 3, withTimezone: true }).notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true })
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { precision: 3, withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { precision: 3, withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { precision: 3, withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// ── Chat ────────────────────────────────────────────────────────────────

export const chatGroup = pgTable("chat_group", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  createdBy: varchar("created_by", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
});

export const chatGroupMember = pgTable(
  "chat_group_member",
  {
    groupId: varchar("group_id", { length: 36 })
      .notNull()
      .references(() => chatGroup.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
    /** When this member archived the chat. A newer message brings it back (like Messenger). */
    archivedAt: timestamp("archived_at", { precision: 3, withTimezone: true }),
    /** No push notifications for this member until then; year 9999 = until they unmute. */
    mutedUntil: timestamp("muted_until", { precision: 3, withTimezone: true }),
    /** `created_at` of the newest message this member has seen here: read receipts ("Seen"). */
    lastReadAt: timestamp("last_read_at", { precision: 3, withTimezone: true }),
    /** `created_at` of the newest message that reached this member's app (chat list or open chat): "Delivered". */
    lastDeliveredAt: timestamp("last_delivered_at", { precision: 3, withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId] }),
    index("chat_group_member_userId_idx").on(table.userId),
  ],
);

export const chatMessage = pgTable(
  "chat_message",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    groupId: varchar("group_id", { length: 36 })
      .notNull()
      .references(() => chatGroup.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Current text; emptied when the message is unsent. */
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
    editedAt: timestamp("edited_at", { precision: 3, withTimezone: true }),
    /** Set when the author unsends the message (soft delete). */
    deletedAt: timestamp("deleted_at", { precision: 3, withTimezone: true }),
    /**
     * Reactions as { userId: reaction }: one per person. Kept on the row so live queries and
     * polling carry them. shortcut: no per-reaction rows or names, move to a table if you need them.
     */
    reactions: jsonb("reactions").$type<Record<string, string>>().default({}).notNull(),
    /** Who reacted last and when, for "Kai reacted ❤️ to your message" in the chat list. */
    lastReactedBy: varchar("last_reacted_by", { length: 36 }).references(() => user.id, { onDelete: "set null" }),
    lastReactedAt: timestamp("last_reacted_at", { precision: 3, withTimezone: true }),
    /** Last create/edit/unsend/reaction: the polling cursor, so changes reach polling clients too. */
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("chat_message_group_created_idx").on(table.groupId, table.createdAt),
    index("chat_message_group_updated_idx").on(table.groupId, table.updatedAt),
  ],
);

/** Previous versions of an edited message (one row per edit). Cleared when the message is unsent. */
export const chatMessageEdit = pgTable(
  "chat_message_edit",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    messageId: varchar("message_id", { length: 36 })
      .notNull()
      .references(() => chatMessage.id, { onDelete: "cascade" }),
    /** The text before this edit. */
    body: text("body").notNull(),
    /** When that text was written: the message's creation or its previous edit. */
    writtenAt: timestamp("written_at", { precision: 3, withTimezone: true }).notNull(),
    replacedAt: timestamp("replaced_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("chat_message_edit_message_idx").on(table.messageId, table.replacedAt)],
);

/** Who is typing where. A row is refreshed every few seconds while typing; old rows mean "stopped". */
export const chatTyping = pgTable(
  "chat_typing",
  {
    groupId: varchar("group_id", { length: 36 })
      .notNull()
      .references(() => chatGroup.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    updatedAt: timestamp("updated_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.groupId, table.userId] })],
);

/** When each user last had the app open (refreshed with the chat list, every 15 s while visible). */
export const userPresence = pgTable("user_presence", {
  userId: varchar("user_id", { length: 36 })
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  lastSeenAt: timestamp("last_seen_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
});

export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { precision: 3, withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("push_subscription_endpoint_idx").on(table.endpoint),
    index("push_subscription_userId_idx").on(table.userId),
  ],
);

/**
 * Fixed-window request counters, shared by Better Auth (sign-in/sign-up per IP, keys like
 * "127.0.0.1/sign-in/email") and the app's chat limiter (keys like "chat:send:<userId>").
 * `lastRequest` is epoch ms; for app keys it marks the start of the current window.
 */
export const rateLimit = pgTable("rate_limit", {
  id: varchar("id", { length: 36 }).primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
