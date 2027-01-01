"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Braces, ChartCandlestick, KeyRound, Send } from "lucide-react";
import s from "./tester.module.css";

const presets = [
  { label: "Market data", icon: ChartCandlestick, url: "/api/market/collection" },
  { label: "OpenRouter", icon: KeyRound, url: "https://openrouter.ai/api/v1/key" },
  { label: "Custom API", icon: Braces, url: "" },
];
type Result = { status: number; elapsed: number; body?: string; headers?: [string,string][] };

function destination(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.origin === location.origin || url.username || url.password ||
        url.hash || /[\\\s]/.test(raw) || !/^https:\/\//i.test(raw) ||
        [...url.searchParams.keys()].some(name => /token|secret|password|api[_-]?key|^key$|authorization|signature/i.test(name))) return null;
    return url;
  } catch { return null; }
}

async function preview(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return "The API returned an empty body.";
  const decoder = new TextDecoder();
  let text = "";
  let remaining = 32768;
  while (remaining > 0) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value.subarray(0, remaining), { stream: true });
    remaining -= value.byteLength;
  }
  text += decoder.decode();
  if (remaining <= 0) {
    void reader.cancel().catch(() => {});
    return text + "\n… Preview limited to 32 KiB.";
  }
  if (!text.trim()) return "The API returned an empty body.";
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

export function ApiTesterClient() {
  const [mode, setMode] = useState(0);
  const [endpoint, setEndpoint] = useState("");
  const [auth, setAuth] = useState("none");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const secret = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const custom = mode === 2;
  const keyed = auth !== "none";
  const url = custom ? destination(endpoint) : null;

  function clear() {
    if (secret.current) secret.current.value = "";
    setResult(null);
    setError("");
  }

  useEffect(() => {
    const field = () => { if (secret.current) secret.current.value = ""; };
    window.addEventListener("pagehide", field);
    return () => {
      window.removeEventListener("pagehide", field);
      active.current?.abort();
      active.current = null;
    };
  }, []);

  async function run() {
    if (active.current) return;
    const token = secret.current?.value.trim() ?? "";
    clear();
    if (custom && !url) {
      setError("Enter an external HTTPS endpoint without credentials, fragments or key parameters.");
      return;
    }
    if (keyed && (!token || !/^[!-~]+$/.test(token))) {
      setError("Enter just the API key, without spaces or a header prefix.");
      return;
    }
    if (custom && keyed && url) {
      if (token.startsWith("sk-or-") && url.origin !== "https://openrouter.ai") {
        setError("Use the OpenRouter preset for this key.");
        return;
      }
      if (url.href.includes(token) || !window.confirm("Send your key directly to " + url.origin + "?")) return;
    }
    const headers: Record<string,string> = { Accept: "application/json" };
    if (keyed) headers[auth] = auth === "Authorization" ? "Bearer " + token : token;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    const start = performance.now();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url?.href ?? presets[mode].url, {
        method: "GET", headers, credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", cache: "no-store", signal: controller.signal,
      });
      const elapsed = Math.round(performance.now() - start);
      const data: Result = { status: response.status, elapsed };
      if (keyed) {
        void response.body?.cancel().catch(() => {});
      } else {
        data.body = await preview(response);
        data.headers = [...response.headers.entries()].filter(([name]) =>
          !/cookie|authorization|token|secret|key/i.test(name)).sort(([a],[b]) => a.localeCompare(b));
      }
      if (active.current === controller) setResult(data);
    } catch {
      if (active.current === controller) setError(controller.signal.aborted
        ? "The request timed out after 10 seconds."
        : "Request failed. Check the URL, connection and browser access (CORS). Redirects are blocked.");
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  return <>
    <section className={s.request} aria-label="Request">
      <div role="group" aria-label="API presets" className={s.presets}>
        {presets.map(({label,icon: Icon},index) => <button key={label} type="button" disabled={pending}
          aria-pressed={mode === index} onClick={() => {
            clear(); setMode(index); setEndpoint(""); setAuth(index === 1 ? "Authorization" : "none");
          }}><Icon aria-hidden size={17}/>{label}</button>)}
      </div>
      <form autoComplete="off" onSubmit={event => { event.preventDefault(); void run(); }}>
        <label htmlFor="target">Endpoint</label>
        <div className={s.endpoint}><b>GET</b>
          <input type={custom ? "url" : "text"} id="target" readOnly={!custom || pending}
            placeholder="https://api.example.com/v1/models" spellCheck={false} autoComplete="off"
            value={custom ? endpoint : presets[mode].url} onChange={event => { clear(); setEndpoint(event.target.value); }}/>
        </div>
        {custom && <label>Authentication
          <select disabled={pending} value={auth} onChange={event => { clear(); setAuth(event.target.value); }}>
            <option value="none">None</option>
            <option value="Authorization">Bearer token</option>
            <option value="X-API-Key">X-API-Key</option>
            <option value="api-key">api-key</option>
          </select>
        </label>}
        {keyed && <label>API key
          <input ref={secret} type="password" autoComplete="new-password" readOnly={pending}
            disabled={custom && !url} spellCheck={false} placeholder="Paste a temporary key" maxLength={4096}
            onChange={() => { setResult(null); setError(""); }}/>
        </label>}
        <p>{mode === 1 ? "Checks your key with OpenRouter. No generation." :
          custom ? "Use a trusted, read-only endpoint that permits browser requests." : "Preview saved USD quotes without a key."}</p>
        {keyed && <p>Sent directly to <strong>{custom ? url?.origin ?? "the selected provider" : "https://openrouter.ai"}</strong>. Cleared after sending.</p>}
        <button type="submit" className={s.send} aria-disabled={pending} aria-busy={pending}>
          <Send size={17} aria-hidden/>{keyed ? "Test key" : "Send request"}
        </button>
      </form>
      <p aria-live="polite" aria-atomic className={pending ? "" : "sr-only"}>
        {pending ? "Sending request…" : result ? `Request complete. HTTP status ${result.status}.` : ""}
      </p>
      {error && <p role="alert">{error}</p>}
    </section>
    {result && <section aria-labelledby="response-heading" className={s.response}>
      <div><h2 id="response-heading">Response</h2><output aria-live="off" data-error={result.status >= 400}>HTTP {result.status}</output>
        <span>{result.elapsed} ms</span></div>
      {result.status >= 400 ? <p role="alert">{result.status === 401 ? "Authentication failed." :
        result.status === 403 ? "Access denied. Check permissions." : result.status === 429 ?
        "Rate limit reached. Try again later." : "The API returned an error."}</p> :
        keyed && <p>{mode === 1 ? "OpenRouter accepted the key." : "Request succeeded. Public endpoints may ignore keys."}</p>}
      {result.body && <>
        <h3 id="body-heading">Response body</h3>
        <pre role="region" aria-labelledby="body-heading" tabIndex={0}>{result.body}</pre>
        <details><summary>Response headers</summary>
          {result.headers?.map(([name,value]) => <p key={name}><strong>{name}</strong> {value}</p>)}
        </details>
      </>}
      <button onClick={clear}>Clear result <ArrowRight size={16} aria-hidden/></button>
    </section>}
  </>;
}
