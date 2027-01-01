import {readAccess} from "@/lib/server-access";
import {canOpen} from "@/lib/access";
import {indexClose} from "@/lib/market-reference";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.FINANCE_RESEARCH_PILOT !== "1") return new Response(null,{status:404});
  const access = await readAccess();
  if (access.role !== "user" || !canOpen(access, "/finance-research-plus/global-markets")) {
    return new Response(null, {status:access.role === "user" ? 403 : 401, headers:{"Cache-Control":"private, no-store"}});
  }
  const symbols = ["DJIA","NASDAQ100","SP500"] as const;
  const rows = await Promise.all(symbols.map(async symbol =>
    [symbol,await indexClose(symbol).catch(()=>null)] as const));
  return Response.json(Object.fromEntries(rows),{headers:{"Cache-Control":"private, no-store"}});
}
