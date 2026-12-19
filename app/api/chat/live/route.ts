import { liveQueryAction } from "@/lib/domain/actions/chat.actions";
import type { LiveKind } from "@/lib/entities/chat.type";

const noStore = { "Cache-Control": "private, no-store" };
const KINDS: readonly LiveKind[] = ["messages", "typing", "reads"];

/**
 * Seal (or renew) one live query for a group: `{ groupId, kind: "messages" | "typing" | "reads" }`.
 * A Route Handler rather than a Server Action: actions run one at a time, and a
 * renewal shouldn't queue behind a pending send. Auth and membership are checked
 * in `liveQueryAction`; the sealed query is a bearer token, so never cache it.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { groupId?: unknown; kind?: unknown } | null;
  const groupId = body?.groupId;
  const kind = body?.kind ?? "messages";
  if (typeof groupId !== "string" || groupId.length === 0 || groupId.length > 36 || !KINDS.includes(kind as LiveKind)) {
    return Response.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  const result = await liveQueryAction(groupId, kind as LiveKind);
  if (!result.ok) {
    if (result.code === "RATE_LIMITED") {
      return Response.json({ error: result.error }, { status: 429, headers: { ...noStore, "Retry-After": "10" } });
    }
    return Response.json({ error: result.error }, { status: 403, headers: noStore });
  }
  return Response.json(result.data ?? { sealedQuery: null }, { headers: noStore });
}
