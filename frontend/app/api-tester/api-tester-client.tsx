"use client";

import { useState } from "react";

const HEALTH_PATH = "/api/v1/health";

type ApiResult = {
  status: number;
  statusText: string;
  headers: [string, string][];
  body: string;
};

export function ApiTesterClient() {
  const [result, setResult] = useState<ApiResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function runHealthCheck() {
    setPending(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(HEALTH_PATH, {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
      });
      setResult({
        status: response.status,
        statusText: response.statusText,
        headers: [...response.headers.entries()].sort(([left], [right]) => left.localeCompare(right)),
        body: await response.text(),
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The request failed.");
    } finally {
      setPending(false);
    }
  }

  return <>
    <section aria-labelledby="guest-access-heading" className="space-y-4 border-y border-[var(--line)] py-6">
      <div>
        <h2 id="guest-access-heading" className="text-xl font-semibold">Guest access</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">One anonymous, read-only endpoint is available.</p>
      </div>
      <div className="space-y-2">
        <p className="font-medium">Research API health</p>
        <code className="text-sm">GET /api/v1/health</code>
      </div>
      <button
        className="min-h-11 rounded border border-[var(--green)] px-4 font-medium text-[var(--green)] disabled:opacity-60"
        disabled={pending}
        onClick={runHealthCheck}
        type="button"
      >
        {pending ? "Requesting…" : "Run anonymous GET request"}
      </button>
    </section>

    <section aria-labelledby="other-tiers-heading" className="space-y-3">
      <h2 id="other-tiers-heading" className="text-xl font-semibold">Other access tiers</h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <dt className="font-medium">User</dt>
          <dd className="text-sm text-[var(--muted)]">Unavailable — pending product-security decision.</dd>
        </div>
        <div className="space-y-1">
          <dt className="font-medium">Subscriber</dt>
          <dd className="text-sm text-[var(--muted)]">Unavailable — pending product-security decision.</dd>
        </div>
      </dl>
    </section>

    {error && <p role="alert" className="text-sm text-red-800">Request failed: {error}</p>}
    {result && <section aria-labelledby="response-heading" className="space-y-4 border-t border-[var(--line)] pt-6">
      <h2 id="response-heading" className="text-xl font-semibold">Response</h2>
      <p>Status: <output>{result.status} {result.statusText}</output></p>
      <div className="space-y-2">
        <h3 className="font-semibold">Response headers</h3>
        {result.headers.length > 0
          ? <dl className="grid gap-2 text-sm sm:grid-cols-[max-content_1fr]">
            {result.headers.map(([name, value]) => <div key={name} className="contents">
              <dt className="font-medium">{name}</dt>
              <dd className="break-all">{value}</dd>
            </div>)}
          </dl>
          : <p className="text-sm text-[var(--muted)]">No readable response headers.</p>}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">Response body</h3>
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded bg-white p-4 text-sm">{result.body}</pre>
      </div>
    </section>}
  </>;
}
