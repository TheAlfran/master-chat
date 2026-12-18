import { sql } from "drizzle-orm";
import { database } from "@/database";

/** Pause `pauseKey` for `pauseMs` from now (Postgres time); extends a running pause. */
export async function pauseSubject(pauseKey: string, pauseMs: number): Promise<void> {
  await database.execute(sql`
    INSERT INTO rate_limit (id, key, count, last_request)
    VALUES (gen_random_uuid()::text, ${pauseKey}, 1, (extract(epoch FROM clock_timestamp()) * 1000)::bigint + ${pauseMs})
    ON CONFLICT (key) DO UPDATE SET count = rate_limit.count + 1, last_request = excluded.last_request
  `);
}
