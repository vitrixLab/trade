// Run after next build. All upstream calls stay on loopback.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { once } from "node:events";

const origin = "http://127.0.0.1:18730";
const cookie = "trade_web_session=" + "a".repeat(43);
const token = "test-only-private-token";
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
  assert.equal(req.url, "/api/v1/auth/session");
  assert.equal(req.headers.authorization, undefined);
  return { email: req.headers.cookie === cookie ? "pilot@example.test" : "other@example.test",
    grant_expires: granted ? Date.now()/1000 + 60 : null, access_role: "user", display_name: "Pilot", expires_at: Date.now()/1000 + 60 };
});
const ai = serve(18732, req => {
  assert.equal(req.headers.cookie, undefined);
  assert.equal(req.headers.authorization, "Bearer " + token);
  calls.push(req.method + " " + req.url);
  return { samples: [{ id: "pilot-only" }], next_offset: null, sample: { id: "test" }, cached: true, secret: token };
});
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","18730"],
  { stdio: "inherit", env: { ...process.env, BACKEND_ORIGIN: "http://127.0.0.1:18731",
    AI_BACKEND_ORIGIN: "http://127.0.0.1:18732", PAPER_PILOT_EMAIL: "pilot@example.test",
    PAPER_RESEARCH_TOKEN: token } });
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
  for (const action of ["reuse", "refresh"]) {
    const response = await fetch(url + "?action=" + action, { method: "POST", headers });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { sample: { id: "test" }, cached: true });
  }
  assert.deepEqual(calls, ["GET /api/v1/ai/mock-trades?limit=5&offset=5",
    "POST /api/v1/ai/mock-trades", "POST /api/v1/ai/mock-trades?refresh=true"]);
  const html = await (await fetch(origin + "/research", { headers: { cookie } })).text();
  assert.ok(html.includes("Paper Trade Journal") && html.includes("New analyses use OpenRouter credits") && !html.includes(token));
  const guest = await (await fetch(origin + "/research")).text();
  assert.ok(guest.includes("Paper Trade Journal") && guest.includes("with the pilot account"));
  assert.ok(!guest.includes("New analyses use OpenRouter credits") && !guest.includes(token));
  console.log("Paper BFF checks passed");
} finally {
  if (next.exitCode === null) { next.kill(); await once(next, "exit"); }
  account.close(); ai.close();
}
