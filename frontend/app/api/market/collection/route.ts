import { readCollection } from "@/lib/collection-server";
import { isUsdCollection } from "@/lib/usd-collection";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const snapshot = await readCollection();
    if (!isUsdCollection(snapshot)) throw new Error("Invalid USD collection");
    return NextResponse.json(snapshot, { headers });
  } catch {
    return NextResponse.json({ error: "Collection storage unavailable" }, { status: 503, headers });
  }
}
