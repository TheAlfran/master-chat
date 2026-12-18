"use client";

import { REACTIONS, type ReactionKey } from "@/lib/entities/chat.type";

/** Reactions with their counts, in picker order, skipping ones nobody used. */
export function countReactions(reactions: Record<string, ReactionKey>) {
  const counts = new Map<ReactionKey, number>();
  for (const reaction of Object.values(reactions)) counts.set(reaction, (counts.get(reaction) ?? 0) + 1);
  return (Object.keys(REACTIONS) as ReactionKey[])
    .filter((reaction) => counts.has(reaction))
    .map((reaction) => ({ reaction, count: counts.get(reaction)! }));
}
