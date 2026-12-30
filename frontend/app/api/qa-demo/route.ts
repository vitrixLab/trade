import { NextRequest, NextResponse } from "next/server";
import { demoCookie, demoPreview } from "@/lib/qa-demo.mjs";

const headers = { "Cache-Control": "private, no-store" };
const attributes = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;
const sample = { email: "demo@example.invalid", display_name: "Demo tester", workspaces: [] };

function error(status: number, detail = "Demo unavailable.") {
  return NextResponse.json({ detail }, { status, headers });
}

// The preview is a visual fixture. No credentials, identity or membership are issued.
export function GET(request: NextRequest) {
  const preview = demoPreview(request.headers.get("host"));
  if (!preview) return error(404);
  if (request.cookies.has("trade_web_session") ||
      request.cookies.get(demoCookie)?.value !== preview.marker) return error(401);
  return NextResponse.json(sample, { headers });
}

export async function POST(request: NextRequest) {
  const preview = demoPreview(request.headers.get("host"));
  if (!preview) return error(404);
  if (request.headers.get("origin") !== preview.origin) return error(403);
  if (request.cookies.has("trade_web_session")) return error(409, "Sign out of your account first.");
  if (await request.text()) return error(400, "Sample mode does not accept credentials.");
  const response = NextResponse.json(sample, { headers });
  response.cookies.set(demoCookie, preview.marker, attributes);
  return response;
}

export function DELETE(request: NextRequest) {
  const host = request.headers.get("host");
  const preview = demoPreview(host);
  // A stale sample cookie suppresses API forwarding even after the opt-in ends.
  // Allow only its removal, never renewal, after the off switch.
  if (!preview && (!host || !request.cookies.has(demoCookie))) return error(404);
  const expected = preview?.origin ?? request.nextUrl.protocol + "//" + host;
  if (request.headers.get("origin") !== expected) return error(403);
  const response = new NextResponse(null, { status: 204, headers });
  response.cookies.set(demoCookie, "", { ...attributes, maxAge: 0 });
  return response;
}
