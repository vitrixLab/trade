"use client";

import { useEffect, useRef, useState } from "react";

const HEALTH_PATH = "/api/v1/health";
const HEALTH_TIMEOUT_MS = 10_000;

type ApiResult = {
  status: number;
  statusText: string;
  headers: [string, string][];
  body: string;
};

export function ApiTesterClient() {
  const [result, setResult] = useState<ApiResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(true);

  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const start = window.setTimeout(() => void runHealthCheck(), 0);
    return () => {
      window.clearTimeout(start);
      active.current?.abort();
      active.current = null;
    };
  }, []);

  async function runHealthCheck() {
    active.current?.abort();
    setPending(true);
    setError(null);
    setResult(null);

    const controller = new AbortController();
    active.current = controller;
    const timeout = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

    try {
      const response = await fetch(HEALTH_PATH, {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        signal: controller.signal,
      });
      const body = await response.text();
      if (active.current !== controller) return;
      setResult({
        status: response.status,
        statusText: response.statusText,
        headers: [...response.headers.entries()].sort(([left], [right]) => left.localeCompare(right)),
        body: body.trim() ? body : "The API returned an empty body.",
      });
    } catch {
      if (active.current !== controller) return;
      setError(controller.signal.aborted
        ? "The health check timed out after 10 seconds. Please try again."
        : "Could not reach the API. Check your connection and run the request again.");
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) setPending(false);
    }
  }

  return <>
    <section aria-labelledby="guest-access-heading" className="space-y-4 border-y border-[var(--line)] py-6">
      <div>
        <h2 id="guest-access-heading" className="text-xl font-semibold">Guest access</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">This page checks the research API automatically. Run it again to refresh the result.</p>
      </div>
      <div className="space-y-2">
        <p className="font-medium">Research API health</p>
        <code className="text-sm">GET /api/v1/health</code>
      </div>
      <button
        className="min-h-11 rounded border border-[var(--green)] px-4 font-medium text-[var(--green)] aria-disabled:cursor-wait aria-disabled:bg-[#edf5ef]"
        aria-disabled={pending}
        onClick={() => { if (!pending) void runHealthCheck(); }}
        type="button"
      >
        Run anonymous GET request
      </button>
      <p aria-live="polite" aria-atomic="true" className={pending ? "text-sm" : "sr-only"}>
        {pending ? "Checking API health…" : result ? `Request complete. HTTP status ${result.status}.` : ""}
      </p>
    </section>

    {error && <p role="alert" className="text-sm text-red-800">Request failed: {error}</p>}
    {result && <section aria-labelledby="response-heading" className="space-y-4 border-t border-[var(--line)] pt-6">
      <h2 id="response-heading" className="text-xl font-semibold">Response</h2>
      <p>Status: <output aria-live="off">{result.status} {result.statusText}</output></p>
      {result.status >= 400 && <p role="alert" className="text-sm text-red-800">The health endpoint returned an error. Review the response below or run the request again.</p>}
      <div className="space-y-2">
        <h3 id="body-heading" className="font-semibold">Response body</h3>
        <pre role="region" aria-labelledby="body-heading" tabIndex={0} className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[#183b30] p-4 text-sm text-white">{result.body}</pre>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">Response headers</h3>
        {result.headers.length > 0
          ? <dl className="divide-y text-sm">
            {result.headers.map(([name, value]) => <div key={name} className="grid gap-1 py-2 [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
              <dt className="font-medium">{name}</dt>
              <dd className="break-all">{value}</dd>
            </div>)}
          </dl>
          : <p className="text-sm text-[var(--muted)]">No readable response headers.</p>}
      </div>
    </section>}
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

  </>;
}
