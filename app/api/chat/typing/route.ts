import { typingAction } from "@/lib/domain/actions/chat.actions";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * `{ groupId, typing }`: start (refresh) or stop the caller's typing indicator.
 * A Route Handler so frequent pings never queue behind a Server Action such as a send.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { groupId?: unknown; typing?: unknown } | null;
  const groupId = body?.groupId;
  if (typeof groupId !== "string" || groupId.length === 0 || groupId.length > 36 || typeof body?.typing !== "boolean") {
    return Response.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  const result = await typingAction(groupId, body.typing);
  if (!result.ok) {
    const status = result.code === "RATE_LIMITED" ? 429 : 403;
    return Response.json({ error: result.error }, { status, headers: noStore });
  }
  return new Response(null, { status: 204, headers: noStore });
}
