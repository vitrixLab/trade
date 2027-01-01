import assert from 'node:assert/strict';
import test from 'node:test';
import configure from './next.config.js';
import { aiBackendOrigin } from './lib/backend-origin.mjs';
import { demoPreview } from './lib/qa-demo.mjs';

const primary = 'https://primary.example';
const missing = [{ type: 'cookie', key: '__Host-trade_qa_demo' }];
const general = { source: '/api/v1/:path*', missing, destination: primary + '/api/v1/:path*' };
const config = configure('test');
const active = Date.parse('2027-01-01T00:00:00Z');

test('public demo only on the opted-in QA v2 custom domain', () => {
  const host = 'trade.thekeithhopkins.com';
  const env = { VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'qa/fe-localhost-eye-test-v2',
    QA_DEMO_ENABLED: '1' };
  assert.deepEqual(demoPreview(host, env, Date.parse("2027-01-08T15:59:59Z")), { origin: 'https://' + host, marker: 'public-sample-v2' });
  assert.ok(demoPreview(host, env, Date.parse("2050-01-01T00:00:00Z")));
  assert.equal(demoPreview('trade-dev.thekeithhopkins.com', env, active), undefined);
  for (const override of [{ QA_DEMO_ENABLED: undefined }, { VERCEL_ENV: 'preview' }, { VERCEL_GIT_COMMIT_REF: 'main' }]) {
    assert.equal(demoPreview(host, { ...env, ...override }, active), undefined);
  }
});

test('the opt-in sample expires and stays on its QA preview host', () => {
  const host = 'qa-fixture.vercel.app';
  const env = { VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'qa/fe-localhost-eye-test-v2',
    VERCEL_BRANCH_URL: host, QA_DEMO_ENABLED: '1' };
  assert.equal(demoPreview(host, { ...env, QA_DEMO_UNTIL: '2000-01-01T00:00:00Z' }, active), undefined);
  assert.deepEqual(demoPreview(host, env, Date.parse('2027-01-01')),
    { origin: 'https://' + host, marker: 'sample-v2' });
  assert.equal(demoPreview('another.vercel.app', env, active), undefined);
  const review = { ...env, VERCEL_GIT_COMMIT_REF: 'qa/claude-live-audit-20261229', VERCEL_URL: 'qa-build.vercel.app' };
  assert.ok(demoPreview(review.VERCEL_URL, review, active));
  assert.equal(demoPreview(review.VERCEL_URL, {...review, QA_DEMO_ENABLED:'0'}, active), undefined);
  assert.equal(demoPreview('trade.thekeithhopkins.com', {...review, VERCEL_ENV:'production'}, active), undefined);
  assert.equal(demoPreview('example.com', { ...env, VERCEL_BRANCH_URL: 'example.com' }, active), undefined);
  for (const override of [{ VERCEL: '' }, { VERCEL_ENV: 'production' }, { VERCEL_ENV: 'development' },
    { VERCEL_GIT_COMMIT_REF: 'main' }, { QA_DEMO_ENABLED: undefined }, { QA_DEMO_ENABLED: '0' },
    { QA_DEMO_ENABLED: 'true' }]) {
    assert.equal(demoPreview(host, { ...env, ...override }, active), undefined);
  }
});

for (const [environment, host] of [
  ['production', 'trade.thekeithhopkins.com'],
  ['preview', 'qa-fixture.vercel.app'],
]) {
  test(environment + ' supports manual shutdown and explicit deadlines', () => {
    const env = { VERCEL: '1', VERCEL_ENV: environment, VERCEL_BRANCH_URL: host,
      VERCEL_GIT_COMMIT_REF: 'qa/fe-localhost-eye-test-v2', QA_DEMO_ENABLED: '1' };
    const end = Date.parse('2027-01-08T16:00:00Z');
    for (const deadline of [undefined, "manual", "2030-01-01T00:00:00Z"]) {
      const settings = { ...env, QA_DEMO_UNTIL: deadline };
      assert.ok(demoPreview(host, settings, end - 1));
      assert.ok(demoPreview(host, settings, end));
      assert.ok(demoPreview(host, settings, end + 1));
    }
    const early = { ...env, QA_DEMO_UNTIL: '2027-01-01T00:00:00Z' };
    assert.ok(demoPreview(host, early, active - 1));
    assert.equal(demoPreview(host, early, active), undefined);
    assert.equal(demoPreview(host, { ...env, QA_DEMO_UNTIL: 'invalid' }, active), undefined);
    assert.equal(demoPreview(host, { ...env, QA_DEMO_ENABLED: '0' }, active), undefined);
  });
}

test('AI origin falls back to the primary without a duplicate rule', async () => {
  process.env.BACKEND_ORIGIN = primary;
  for (const origin of ['', primary + '/']) {
    process.env.AI_BACKEND_ORIGIN = origin;
    assert.equal(aiBackendOrigin(), primary);
    assert.deepEqual((await config.rewrites()).beforeFiles, [general]);
  }
});

test('AI precedes the general API and both exclude QA demo sessions', async () => {
  process.env.BACKEND_ORIGIN = primary;
  process.env.AI_BACKEND_ORIGIN = 'https://ai.example/';
  assert.deepEqual((await config.rewrites()).beforeFiles, [
    { source: '/api/v1/ai/:path*', missing, destination: 'https://ai.example/api/v1/ai/:path*' },
    general,
  ]);
});

test('hosted builds reject insecure or non-origin AI destinations', async () => {
  process.env.BACKEND_ORIGIN = primary;
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  for (const origin of ['http://ai.example', 'https://ai.example/path', 'https://user@ai.example', 'invalid']) {
    process.env.AI_BACKEND_ORIGIN = origin;
    await assert.rejects(config.rewrites(), /AI_BACKEND_ORIGIN/);
  }
});
