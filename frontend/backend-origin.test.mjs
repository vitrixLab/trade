import assert from 'node:assert/strict';
import test from 'node:test';
import configure from './next.config.js';
import { aiBackendOrigin } from './lib/backend-origin.mjs';
import { demoPreview } from './lib/qa-demo.mjs';

const primary = 'https://primary.example';
const missing = [{ type: 'cookie', key: '__Host-trade_qa_demo' }];
const general = { source: '/api/v1/:path*', missing, destination: primary + '/api/v1/:path*' };
const config = configure('test');

test('the QA display window is bound to one branch, preview host and explicit UTC deadline', () => {
  const host = 'qa-fixture.vercel.app';
  const env = { VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'qa/fe-localhost-eye-test-v2',
    VERCEL_BRANCH_URL: host, QA_DEMO_UNTIL: '2030-01-01T00:00:00Z' };
  const end = Date.parse(env.QA_DEMO_UNTIL);
  assert.equal(demoPreview(host, env, end - 1).until, end);
  assert.equal(demoPreview(host, env, end - 1).validFor, 1001);
  assert.equal(demoPreview(host, env, end), undefined);
  assert.equal(demoPreview(host, env, end + 1), undefined);
  assert.equal(demoPreview('another.vercel.app', env, end - 1), undefined);
  assert.equal(demoPreview('example.com', { ...env, VERCEL_BRANCH_URL: 'example.com' }, end - 1), undefined);
  for (const override of [{ VERCEL: '' }, { VERCEL_ENV: 'production' }, { VERCEL_ENV: 'development' },
    { VERCEL_GIT_COMMIT_REF: 'main' }, { QA_DEMO_UNTIL: undefined }, { QA_DEMO_UNTIL: '2030-01-01' },
    { QA_DEMO_UNTIL: '2030-02-30T00:00:00Z' }]) {
    assert.equal(demoPreview(host, { ...env, ...override }, end - 1), undefined);
  }
});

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
