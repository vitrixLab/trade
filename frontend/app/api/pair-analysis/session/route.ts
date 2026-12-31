import { memoSession } from "@/lib/memo-session";
import { readAccess } from "@/lib/server-access";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (request.headers.get("origin") !== new URL(request.url).protocol + "//" + request.headers.get("host") ||
      request.headers.get("x-paper-action") !== "session") {
    return new Response(null, { status: 403, headers });
  }
  const access = await readAccess();
  if (!access.paperPilot) {
    return new Response(null, { status: access.unavailable ? 503 : access.role === "user" ? 403 : 401, headers });
  }
  return Response.json(await memoSession(), { headers });
}
