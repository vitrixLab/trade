// QA-V2-ONLINE-DEMO. A display preference for sample pages, never an account session.
export const demoCookie = "__Host-trade_qa_demo";

/** @param {string | null | undefined} host */
export function demoPreview(host, env = process.env, now = Date.now()) {
  const { VERCEL, VERCEL_ENV, VERCEL_GIT_COMMIT_REF, VERCEL_BRANCH_URL, QA_DEMO_UNTIL } = env;
  if (VERCEL !== "1" || VERCEL_ENV !== "preview" || VERCEL_GIT_COMMIT_REF !== "qa/fe-localhost-eye-test-v2" ||
      !host || host !== VERCEL_BRANCH_URL || !/^[a-z0-9-]+\.vercel\.app$/.test(host) ||
      !QA_DEMO_UNTIL || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(QA_DEMO_UNTIL)) return;
  const until = Date.parse(QA_DEMO_UNTIL);
  if (!Number.isFinite(until) || until <= now ||
      new Date(until).toISOString() !== QA_DEMO_UNTIL.replace("Z", ".000Z")) return;
  return { origin: "https://" + host, until, marker: "sample-" + until, validFor: until - now + 1000 };
}
