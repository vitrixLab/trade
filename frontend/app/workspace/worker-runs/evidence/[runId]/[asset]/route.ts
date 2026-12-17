import { readWorkerRunEvidence } from "@/lib/worker-run-fixture";

export async function GET(_request: Request, { params }: RouteContext<"/workspace/worker-runs/evidence/[runId]/[asset]">) {
  const { runId, asset } = await params;
  const headers = { "Cache-Control": "no-store" };
  try {
    const evidence = await readWorkerRunEvidence(runId, asset);
    if (!evidence) return new Response(null, { status: 404, headers });

    return new Response(new Uint8Array(evidence.bytes), {
      headers: {
        ...headers,
        "Content-Type": evidence.mediaType,
        "Content-Disposition": 'attachment; filename="' + evidence.filename + '"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return new Response(null, { status: 404, headers });
    }
    return Response.json({ error: "Fixture evidence unavailable" }, { status: 503, headers });
  }
}
