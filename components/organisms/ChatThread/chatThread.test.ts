import { expect, test } from "bun:test";
import type { ChatMessageView, ReadRow } from "@/lib/entities/chat.type";
import { deliveryStatus, seenByMessage } from "./chatThread.hooks";

const msg = (id: string, authorId: string, createdAt: string): ChatMessageView => ({
  id, groupId: "g", body: id, createdAt, editedAt: null, deletedAt: null, updatedAt: createdAt,
  reactions: {}, author: { id: authorId, name: authorId },
});

const receipt = (user_id: string, read: string | Date | null, delivered: string | Date | null = read): ReadRow => ({
  user_id, user_name: user_id.toUpperCase(), last_read_at: read, last_delivered_at: delivered,
});

const messages = [
  msg("m1", "ann", "2026-01-01T10:00:00.000Z"),
  msg("m2", "bob", "2026-01-01T10:01:00.000Z"),
  msg("m3", "ann", "2026-01-01T10:02:00.000Z"),
];

test("each reader sits under the newest message they have seen", () => {
  const seen = seenByMessage(messages, [
    receipt("cat", "2026-01-01T10:02:00.000Z"),
    receipt("dan", "2026-01-01T10:01:30.000Z"),
  ]);
  expect(seen.get("m3")?.map((u) => u.id)).toEqual(["cat"]);
  expect(seen.get("m2")?.map((u) => u.id)).toEqual(["dan"]);
  expect(seen.has("m1")).toBe(false);
});

test("no receipt under the reader's own message, before any loaded message, or when only delivered", () => {
  const seen = seenByMessage(messages, [
    receipt("bob", new Date("2026-01-01T10:01:00.000Z")),
    receipt("eve", "2025-12-31T00:00:00.000Z"),
    receipt("fay", null, "2026-01-01T10:02:00.000Z"),
  ]);
  expect(seen.size).toBe(0);
});

test("delivered once any member's app has the message, else sent", () => {
  expect(deliveryStatus(messages[2], [receipt("cat", null, "2026-01-01T10:02:00.000Z")])).toBe("delivered");
  expect(deliveryStatus(messages[2], [receipt("cat", "2026-01-01T10:01:00.000Z")])).toBe("sent");
  expect(deliveryStatus(messages[2], undefined)).toBe("sent");
});
