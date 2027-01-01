import { memoSession } from "@/lib/memo-session";
import { aiBackendOrigin } from "@/lib/backend-origin.mjs";
import { paperHeaders, readAccess } from "@/lib/server-access";

export const maxDuration = 90;

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function handle(request: Request) {
  const url = new URL(request.url);
  const post = request.method === "POST";
  // Next can normalize loopback hostnames in request.url. Preserve the browser's host and port.
  const expectedOrigin = url.protocol + "//" + request.headers.get("host");
  if (post && (request.headers.get("origin") !== expectedOrigin ||
      request.headers.get("x-paper-action") !== "generate")) return reply(null, 403);
  const access = await readAccess();
  if (access.unavailable) return reply(null, 503);
  if (!access.paperPilot) return reply(null, access.role === "user" ? 403 : 401);

  if (request.headers.get("x-memo-scope") !== (await memoSession()).scope) return reply(null, 403);
  const offset = url.searchParams.get("offset") ?? "0";
  const action = url.searchParams.get("action") ?? "reuse";
  if (!/^\d{1,8}$/.test(offset) || !["reuse", "refresh"].includes(action)) return reply(null, 400);
  const query = post ? (action === "refresh" ? "?refresh=true" : "") : "?limit=5&offset=" + offset;
  try {
    const result = await fetch(aiBackendOrigin() + "/api/v1/ai/paper/mock-trades" + query, {
      method: request.method, redirect: "error", cache: "no-store",
      headers: paperHeaders(access),
      signal: AbortSignal.timeout(post ? 80000 : 10000),
    });
    if (!result.ok) return reply(null, result.status === 429 ? 429 : 502);
    const data = await result.json();
    if (post) return reply({ sample: data.sample, cached: data.cached });
    return reply({ samples: data.samples, next_offset: data.next_offset });
  } catch {
    return reply(null, 502);
  }
}

export { handle as GET, handle as POST };
