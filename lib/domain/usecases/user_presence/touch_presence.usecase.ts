import { sql } from "drizzle-orm";
import { database } from "@/database";
import { userPresence } from "@/database/schema";

/** The user has the app open now. */
export async function touchPresence(userId: string) {
  await database
    .insert(userPresence)
    .values({ userId })
    .onConflictDoUpdate({
      target: userPresence.userId,
      set: { lastSeenAt: sql`now()` },
      // Every tab checks in each 15 s; one write per 30 s is plenty for a 60 s "online" window.
      setWhere: sql`${userPresence.lastSeenAt} < now() - interval '30 seconds'`,
    });
}
