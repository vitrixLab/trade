import assert from 'node:assert/strict';
import test from 'node:test';
import configure from './next.config.js';
import { aiBackendOrigin } from './lib/backend-origin.mjs';

const primary = 'https://primary.example';
const general = { source: '/api/v1/:path*', destination: primary + '/api/v1/:path*' };
const config = configure('test');

test('AI origin falls back to the primary without a duplicate rule', async () => {
  process.env.BACKEND_ORIGIN = primary;
  for (const origin of ['', primary + '/']) {
    process.env.AI_BACKEND_ORIGIN = origin;
    assert.equal(aiBackendOrigin(), primary);
    assert.deepEqual((await config.rewrites()).beforeFiles, [general]);
  }
});

test('AI rewrite takes precedence over the general API', async () => {
  process.env.BACKEND_ORIGIN = primary;
  process.env.AI_BACKEND_ORIGIN = 'https://ai.example/';
  assert.deepEqual((await config.rewrites()).beforeFiles, [
    { source: '/api/v1/ai/:path*', destination: 'https://ai.example/api/v1/ai/:path*' },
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
