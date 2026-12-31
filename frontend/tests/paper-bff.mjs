// Run after next build. All upstream calls stay on loopback.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { once } from "node:events";

const origin = "http://127.0.0.1:18730";
const cookie = "trade_web_session=" + "a".repeat(43);
const replacement = cookie.replace(/a+$/, "c".repeat(43));
const token = "test-only-private-token";
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const calls = [];
function serve(port, handle) {
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(handle(req)));
  });
  return server.listen(port, "127.0.0.1");
}
let granted = false;
const account = serve(18731, req => {
  if (req.url === "/api/v1/market/collection") return { items: [] };
  assert.equal(req.url, "/api/v1/auth/session");
  assert.equal(req.headers.authorization, undefined);
  return { email: "pilot@example.test",
    user_id: req.headers.cookie === cookie ? a : req.headers.cookie === replacement ? b : undefined,
    grant_expires: granted ? Date.now()/1000 + 60 : null, access_role: "user", display_name: "Pilot", expires_at: Date.now()/1000 + 60 };
});
const ai = serve(18732, req => {
  assert.equal(req.headers.cookie, undefined);
  const owner = req.headers["x-paper-owner"];
  assert.ok(owner === a || owner === b);
  assert.equal(req.headers.authorization, "Bearer " + token + owner);
  calls.push(req.method + " " + req.url);
  return { samples: [{ id: owner === a ? "pilot-only" : "second-only" }], next_offset: null, sample: { id: "test" }, cached: true, secret: token };
});
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","18730"],
  { stdio: "inherit", env: { ...process.env, BACKEND_ORIGIN: "http://127.0.0.1:18731",
    AI_BACKEND_ORIGIN: "http://127.0.0.1:18732", PAPER_PILOT_TOKENS: JSON.stringify({ [a]: token + a, [b]: token + b }) } });
try {
  const url = origin + "/api/paper-trades";
  for (let i = 0; i < 60; i++) {
    try { await fetch(url); break; } catch { await wait(500); }
  }
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await fetch(url, { headers: { cookie: cookie.replace(/a+$/, "b".repeat(43)) } })).status, 403);
  assert.equal((await fetch(url, { headers: { cookie } })).status, 403);
  granted = true;
  assert.equal((await fetch(url, { headers: { cookie: cookie.replace(/a+$/, "b".repeat(43)) } })).status, 403);
  const headers = { cookie, origin, "x-paper-action": "generate" };
  assert.equal((await fetch(url, { method: "POST", headers: { ...headers, origin: "https://other.test" } })).status, 403);
  const analysis = origin + "/api/pair-analysis?symbol=";
  assert.equal((await fetch(analysis + "BAD", { method: "POST", headers })).status, 400);
  assert.equal((await fetch(analysis + "SOLUSD", { method: "POST", headers: { origin, "x-paper-action": "generate" } })).status, 401);
  assert.equal((await fetch(analysis + "SOLUSD", { method: "POST", headers: { ...headers, origin: "https://other.test" } })).status, 403);
  const session = (value, referrer = origin) => fetch(origin + "/api/pair-analysis/session", {
    method: "POST", headers: { cookie: value, origin: referrer, "x-paper-action": "session" },
  });
  assert.equal((await session("")).status, 401);
  assert.equal((await session(cookie, "https://other.test")).status, 403);
  const initial = await session(cookie);
  assert.equal(initial.status, 200);
  assert.match(initial.headers.get("cache-control"), /no-store/);
  const first = await initial.json();
  const second = await (await session(replacement)).json();
  assert.equal(typeof first.key, "string");
  assert.equal(typeof first.scope, "string");
  assert.ok(first.scope !== second.scope && first.key !== second.key);
  assert.ok(first.key === (await (await session(cookie)).json()).key);
  for (const scope of ["", second.scope]) {
    const denied = await fetch(analysis + "SOLUSD", {
      method: "POST", headers: { ...headers, "x-memo-scope": scope },
    });
    assert.equal(denied.status, 403);
  }
  granted = false;
  assert.equal((await session(cookie)).status, 403);
  granted = true;
  assert.equal(calls.length, 0);
  headers["x-memo-scope"] = first.scope;
  headers["x-paper-owner"] = b; // The server must ignore client-supplied ownership.
  assert.equal((await fetch(url, { headers: { ...headers, cookie: replacement } })).status, 403);
  assert.equal(calls.length, 0);
  const history = await fetch(url + "?offset=5", { headers });
  assert.equal(history.status, 200);
  assert.match(history.headers.get("cache-control"), /no-store/);
  assert.deepEqual(await history.json(), { samples: [{ id: "pilot-only" }], next_offset: null });
  const otherHistory = await fetch(url + "?offset=5", {
    headers: { cookie: cookie.replace(/a+$/, "b".repeat(43)) },
  });
  assert.equal(otherHistory.status, 403);
  assert.ok(!(await otherHistory.text()).includes("pilot-only"));
  assert.equal(calls.length, 1);
  const bHistory = await fetch(url, { headers: { cookie: replacement, "x-memo-scope": second.scope } });
  assert.deepEqual((await bHistory.json()).samples, [{ id: "second-only" }]);
  for (const action of ["reuse", "refresh"]) {
    const response = await fetch(url + "?action=" + action, { method: "POST", headers });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { sample: { id: "test" }, cached: true });
  }
  assert.deepEqual(calls, ["GET /api/v1/ai/paper/mock-trades?limit=5&offset=5",
    "GET /api/v1/ai/paper/mock-trades?limit=5&offset=0",
    "POST /api/v1/ai/paper/mock-trades", "POST /api/v1/ai/paper/mock-trades?refresh=true"]);
  const html = await (await fetch(origin + "/research", { headers: { cookie } })).text();
  assert.ok(html.includes("Paper Trade Journal") && html.includes("New analyses use OpenRouter credits") && !html.includes(token));
  const guest = await (await fetch(origin + "/research")).text();
  assert.ok(guest.includes("Paper Trade Journal") && guest.includes("with the pilot account"));
  assert.ok(!guest.includes("New analyses use OpenRouter credits") && !guest.includes(token));
  if (process.argv.includes("--browser")) {
    const { checkMemoIsolation } = await import("./memo-isolation.mjs");
    await checkMemoIsolation(origin, cookie, replacement);
    console.log("Market memo browser isolation passed");
  }
  console.log("Paper BFF checks passed");
} finally {
  if (next.exitCode === null) { next.kill(); await once(next, "exit"); }
  account.close(); ai.close();
}
