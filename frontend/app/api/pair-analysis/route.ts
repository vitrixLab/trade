import { aiBackendOrigin } from "@/lib/backend-origin.mjs";
import { chartPairs } from "@/lib/chart-data";
import { marketSnapshot } from "@/lib/analysis-market";
import { memoSession } from "@/lib/memo-session";
import { paperHeaders, readAccess } from "@/lib/server-access";

export const maxDuration = 100;

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function handle(request: Request) {
  const url = new URL(request.url);
  const pair = chartPairs.find(p => p.symbol === url.searchParams.get("symbol"));
  if (!pair) return reply(null, 400);
  const paid = request.method === "POST";
  if (paid && (request.headers.get("origin") !== url.protocol + "//" + request.headers.get("host") ||
      request.headers.get("x-paper-action") !== "generate")) return reply(null, 403);
  const access = paid ? await readAccess() : null;
  if (access) {
    if (access.unavailable) return reply(null, 503);
    if (!access.paperPilot) return reply(null, access.role === "user" ? 403 : 401);
    if (request.headers.get("x-memo-scope") !== (await memoSession()).scope) return reply(null, 403);
  }
  const snapshot = await marketSnapshot(pair.symbol, !paid && url.searchParams.get("chart") === "1").catch(() => null);
  if (!snapshot) return reply({ error: "quote" }, 503);
  if (!access) return reply(snapshot);
  const input = {
    instrument_id: pair.symbol,
    market_context: JSON.stringify(snapshot),
    research_question: "Assess this USD pair as of the quoted observation. Give bullish, neutral and bearish scenarios, risks, invalidation conditions and confidence. Use only supplied data. If a range is present, discuss its low and high as candidate support and resistance over the prior 24 closed hourly candles. Otherwise explicitly say support, resistance and trend cannot be inferred from one quote. Do not invent levels, news or price history.",
  };
  try {
    const response = await fetch(aiBackendOrigin() + "/api/v1/ai/paper/research", {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(80000),
      headers: { ...paperHeaders(access), "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) return reply(null, response.status === 429 ? 429 : 502);
    const output = await response.json();
    if (output.instrument_id !== pair.symbol || !output.memo_id || !output.title ||
        !Array.isArray(output.invalidation_conditions)) return reply(null, 502);
    return reply({ id: output.memo_id, generated_at: output.generated_at, input, output,
      generation: { model: output.model_used, prompt_version: "market-v1" }, snapshot });
  } catch {
    return reply(null, 502);
  }
}

export { handle as GET, handle as POST };
